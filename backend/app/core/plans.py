"""Canonical definition of Schematic subscription plans and tier limits.
Shared across billing services, quota gating, and frontend plan exports.
"""

from typing import Dict, Any, List

PLAN_TIERS: Dict[str, Dict[str, Any]] = {
    "free": {
        "code": "free",
        "name": "Free",
        "tagline": "Exploratory Architecture CAD",
        "price_inr": 0,
        "annual_price_inr": 0,
        "currency": "INR",
        "interval": "month",
        "recommended": False,
        "features": [
            "1 workspace",
            "Up to 2 projects",
            "Up to 3 scenes per project",
            "10 AI generations / month",
            "Interactive public viewer (with 'Made with Schematic' badge)",
            "Community Discord support",
        ],
        "limits": {
            "max_workspaces": 1,
            "max_projects": 2,
            "max_scenes_per_project": 3,
            "monthly_ai_generations": 10,
            "exports_allowed": False,
            "badge_removed": False,
            "og_image_generation": False,
            "narration_and_notes": False,
            "max_seats": 1,
            "api_access": False,
            "collaboration": False,
            "analytics_history_days": 0,
            "support_tier": "community",
        },
    },
    "solo": {
        "code": "solo",
        "name": "Solo",
        "tagline": "The Affordable Professional Plan",
        "price_inr": 299,
        "annual_price_inr": 2499,  # ~Rs 208/mo (2 months free)
        "currency": "INR",
        "interval": "month",
        "recommended": True,
        "features": [
            "1 workspace",
            "Up to 10 projects",
            "Unlimited scenes",
            "100 AI generations / month",
            "'Made with Schematic' badge removed",
            "Custom shareable public links",
            "High-fidelity PDF & PPTX vector exports",
            "30-day analytics history",
            "Direct email support",
        ],
        "limits": {
            "max_workspaces": 1,
            "max_projects": 10,
            "max_scenes_per_project": -1,  # unlimited
            "monthly_ai_generations": 100,
            "exports_allowed": True,
            "badge_removed": True,
            "og_image_generation": False,
            "narration_and_notes": False,
            "max_seats": 1,
            "api_access": False,
            "collaboration": False,
            "analytics_history_days": 30,
            "support_tier": "email",
        },
    },
    "pro": {
        "code": "pro",
        "name": "Pro",
        "tagline": "Full Architectural Mastery & Automation",
        "price_inr": 699,
        "annual_price_inr": 5999,  # ~Rs 500/mo (2 months free)
        "currency": "INR",
        "interval": "month",
        "recommended": False,
        "features": [
            "1 workspace",
            "Unlimited projects & scenes",
            "500 AI generations / month",
            "Priority AI queue & rapid synthesis",
            "Full analytics history & heatmaps",
            "Automated 1200x630 OpenGraph blueprint previews",
            "Stage narration audio & private presenter notes",
            "Developer API keys (sk_...) & programmatic export",
            "Priority email & chat support",
        ],
        "limits": {
            "max_workspaces": 1,
            "max_projects": -1,  # unlimited
            "max_scenes_per_project": -1,  # unlimited
            "monthly_ai_generations": 500,
            "exports_allowed": True,
            "badge_removed": True,
            "og_image_generation": True,
            "narration_and_notes": True,
            "max_seats": 1,
            "api_access": True,
            "collaboration": False,
            "analytics_history_days": -1,  # full
            "support_tier": "priority",
        },
    },
    "team": {
        "code": "team",
        "name": "Team",
        "tagline": "Real-time Architectural Collaboration for Engineering Teams",
        "price_inr": 1499,
        "annual_price_inr": 12999,  # ~Rs 1083/mo (2 months free)
        "currency": "INR",
        "interval": "month",
        "recommended": False,
        "features": [
            "Everything in Pro",
            "5 team member seats included",
            "Shared workspace with RBAC (Owner, Editor, Viewer)",
            "Real-time multiplayer cursor & node presence",
            "Immutable audit logs & version diffs",
            "Dedicated Slack / Discord channel support",
        ],
        "limits": {
            "max_workspaces": 5,
            "max_projects": -1,
            "max_scenes_per_project": -1,
            "monthly_ai_generations": 1000,
            "exports_allowed": True,
            "badge_removed": True,
            "og_image_generation": True,
            "narration_and_notes": True,
            "max_seats": 5,
            "api_access": True,
            "collaboration": True,
            "analytics_history_days": -1,
            "support_tier": "dedicated",
        },
    },
    "enterprise": {
        "code": "enterprise",
        "name": "Enterprise",
        "tagline": "Sovereign Deployment, SSO & Enterprise Governance",
        "price_inr": 0,  # Custom
        "annual_price_inr": 0,
        "currency": "INR",
        "interval": "custom",
        "recommended": False,
        "features": [
            "Unlimited workspaces & seats",
            "SAML / OIDC Single Sign-On",
            "On-premise / VPC air-gapped deployment",
            "Custom SLA & 99.99% uptime guarantee",
            "Custom AI model fine-tuning & local LLM adapters",
            "Dedicated solutions architect",
        ],
        "limits": {
            "max_workspaces": -1,
            "max_projects": -1,
            "max_scenes_per_project": -1,
            "monthly_ai_generations": -1,
            "exports_allowed": True,
            "badge_removed": True,
            "og_image_generation": True,
            "narration_and_notes": True,
            "max_seats": -1,
            "api_access": True,
            "collaboration": True,
            "analytics_history_days": -1,
            "support_tier": "sla",
        },
    },
}


def get_plan_definition(code: str) -> Dict[str, Any]:
    """Returns the canonical plan specification for a tier code, defaulting to 'free'."""
    return PLAN_TIERS.get(code.lower(), PLAN_TIERS["free"])


def get_all_plans() -> List[Dict[str, Any]]:
    """Returns a list of all active plans for public and dashboard display."""
    return list(PLAN_TIERS.values())
