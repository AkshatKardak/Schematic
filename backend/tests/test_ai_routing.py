"""Tests for AI router: routing by declared type and sniffing on natural types."""
import pytest
from app.services.ai.providers import CompositeAIProvider, TemplateProvider, looks_structured


@pytest.mark.asyncio
async def test_natural_language_with_table_phrase_does_not_route_to_ddl():
    """input_type='natural_language' with content 'the order service creates a table for line items' does not route to the DDL parser."""
    provider = CompositeAIProvider()
    content = "the order service creates a table for line items"
    ir = await provider.generate_schematic("natural_language", {"content": content}, {})

    # Must NOT route to deterministic parser
    assert ir.provider_used != "deterministic_parser"
    # Stage titles and nodes should come from LLM / domain synthesizer, not DDL parser table schema
    for scene in ir.scenes:
        for stage in scene.stages:
            for node in stage.nodes:
                assert node.type != "table"


@pytest.mark.asyncio
async def test_sql_ddl_declared_routes_to_ddl_parser():
    """input_type='sql_ddl' with content 'CREATE TABLE users (id int)' routes to the DDL parser and reports provider_used='deterministic_parser'."""
    provider = CompositeAIProvider()
    content = "CREATE TABLE users (id int);"
    ir = await provider.generate_schematic("sql_ddl", {"content": content}, {})

    assert ir.provider_used == "deterministic_parser"
    assert ir.used_fallback is False
    # Check that DDL parsed tables properly
    labels = [n.label for sc in ir.scenes for s in sc.stages for n in s.nodes]
    assert any("users" in lbl.lower() for lbl in labels)


@pytest.mark.asyncio
async def test_natural_language_with_real_openapi_routes_to_openapi_parser():
    """input_type='natural_language' with a real OpenAPI document still routes to the OpenAPI parser (forgiving path preserved)."""
    provider = CompositeAIProvider()
    content = """
openapi: 3.0.0
info:
  title: Users Service
  version: 1.0.0
paths:
  /users:
    get:
      summary: List users
      responses:
        '200':
          description: OK
"""
    ir = await provider.generate_schematic("natural_language", {"content": content}, {})

    assert ir.provider_used == "deterministic_parser"
    assert ir.used_fallback is False


@pytest.mark.asyncio
async def test_docker_compose_declared_routes_to_compose_parser():
    """input_type='docker_compose' with a valid compose file routes to the Compose parser."""
    provider = CompositeAIProvider()
    content = """
version: '3.8'
services:
  api:
    image: node:18
    ports:
      - "3000:3000"
  db:
    image: postgres:15
"""
    ir = await provider.generate_schematic("docker_compose", {"content": content}, {})

    assert ir.provider_used == "deterministic_parser"
    assert ir.used_fallback is False
    labels = [n.label for sc in ir.scenes for s in sc.stages for n in s.nodes]
    assert any("api" in lbl.lower() for lbl in labels)
    assert any("db" in lbl.lower() for lbl in labels)


def test_looks_structured_helper():
    """Verify looks_structured correctly identifies formats and ignores regular English text."""
    assert looks_structured("openapi: 3.0.0") == "openapi"
    assert looks_structured("version: '3'\nservices:\n  app:\n    image: redis") == "docker_compose"
    assert looks_structured("graph TD\n  A --> B") == "mermaid"
    assert looks_structured("the order service creates a table for line items") is None
    assert looks_structured("Please create table for orders and customers") is None
