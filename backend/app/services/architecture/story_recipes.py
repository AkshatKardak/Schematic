"""Deterministic plain-English story recipes for everyday verticals + subject-aware fallback."""
from __future__ import annotations

import re
from typing import Any

from app.schemas.story import BANNED_STORY_JARGON, StorySpec, validate_story

_STOPWORDS = {
    "a", "an", "the", "and", "or", "for", "with", "to", "of", "in", "on", "at",
    "by", "from", "how", "make", "create", "build", "design", "app", "website",
    "platform", "system", "flow", "story", "service", "users", "people", "manage",
} | set(BANNED_STORY_JARGON)


def _has_word(text: str, words: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(w)}\b", text) for w in words)


def _actor(aid: str, plain_name: str, kind: str, role: str) -> dict[str, Any]:
    return {"id": aid, "plainName": plain_name, "kind": kind, "role": role}


def _link(src: str, dst: str, what_moves: str) -> dict[str, Any]:
    return {"from": src, "to": dst, "whatMoves": what_moves}


def _chapter(title: str, caption: str, action: str, actors: list[str]) -> dict[str, Any]:
    return {"title": title, "caption": caption, "action": action, "actors": actors}


def _recipe_food_delivery() -> dict[str, Any]:
    return {
        "title": "How a Dinner Delivery Reaches Your Door",
        "narrative_shape": "journey",
        "actors": [
            _actor("diner", "Hungry Diner", "person", "Browses local restaurants and places a dinner order."),
            _actor("phone_app", "Delivery Phone App", "phone", "Shows nearby menus, prices, and a live delivery timer."),
            _actor("order_desk", "Order Helper", "brain", "Checks kitchen hours and keeps the order moving cleanly."),
            _actor("menu_shop", "Restaurant Kitchen", "shop", "Cooks the meal fresh and packs it with a pickup tag."),
            _actor("card_pay", "Card Payment Check", "payment", "Confirms the diner's card works before cooking begins."),
            _actor("kitchen_ledger", "Order Record Book", "vault", "Keeps a permanent receipt of dishes, total, and address."),
            _actor("courier", "Nearby Driver", "delivery", "Picks up the warm bag and follows turn-by-turn directions."),
            _actor("route_clock", "Arrival Timer", "clock", "Estimates minutes remaining and spots traffic delays."),
            _actor("door_bell", "Text Updates", "message", "Sends friendly alerts when food leaves the kitchen and arrives."),
            _actor("support_team", "Care Desk", "team", "Steps in immediately with a credit if an item is missing."),
        ],
        "links": [
            _link("diner", "phone_app", "Picks dishes and taps order"),
            _link("phone_app", "order_desk", "Order details and street address"),
            _link("order_desk", "card_pay", "Card hold request"),
            _link("card_pay", "kitchen_ledger", "Confirmed receipt"),
            _link("order_desk", "menu_shop", "Prep ticket for kitchen"),
            _link("menu_shop", "courier", "Sealed hot meal bag"),
            _link("order_desk", "route_clock", "Pickup and drop-off miles"),
            _link("courier", "door_bell", "Arrival at front gate"),
            _link("door_bell", "diner", "Live text notification"),
            _link("diner", "support_team", "Missing-item help request"),
        ],
        "chapters": [
            _chapter("Hungry Tap", "A diner picks dinner on their phone and sends the order.", "arrives", ["diner", "phone_app", "order_desk"]),
            _chapter("Quick Card Check", "The payment helper makes sure the card clears before cooking.", "pays", ["order_desk", "card_pay", "kitchen_ledger"]),
            _chapter("Kitchen Fires Up", "The restaurant kitchen receives the ticket and starts cooking.", "checks", ["order_desk", "menu_shop"]),
            _chapter("Driver Heads Out", "A nearby driver grabs the packed meal and watches the timer.", "delivers", ["menu_shop", "courier", "route_clock"]),
            _chapter("Doorstep Bell", "Live updates alert the diner the moment dinner lands at the door.", "notifies", ["courier", "door_bell", "diner"]),
            _chapter("Easy Fix Guarantee", "If anything goes wrong, the care desk steps in right away.", "recovers", ["diner", "support_team", "kitchen_ledger"]),
        ],
    }


def _recipe_online_store() -> dict[str, Any]:
    return {
        "title": "How an Online Store Ships Your Order",
        "narrative_shape": "journey",
        "actors": [
            _actor("shopper", "Online Shopper", "person", "Browses products, picks sizes, and enters shipping details."),
            _actor("store_site", "Web Storefront", "website", "Displays photos, prices, and what is still in stock."),
            _actor("cart_helper", "Checkout Helper", "brain", "Totals items, tax, and shipping into one clean bill."),
            _actor("stock_vault", "Stock Room Book", "vault", "Counts remaining items and holds yours so no one buys twice."),
            _actor("card_desk", "Card Checkout", "payment", "Takes payment safely and sends back a paid confirmation."),
            _actor("warehouse_team", "Packing Crew", "team", "Pulls items off the shelf and seals them in a box."),
            _actor("shipping_van", "Parcel Van", "delivery", "Carries the boxed order from the warehouse to your street."),
            _actor("eta_clock", "Delivery Window", "clock", "Tracks expected arrival day and promises an afternoon window."),
            _actor("receipt_mail", "Order Emails", "message", "Sends receipt and tracking link right to the shopper's inbox."),
        ],
        "links": [
            _link("shopper", "store_site", "Chooses items for basket"),
            _link("store_site", "cart_helper", "Basket items and address"),
            _link("cart_helper", "stock_vault", "Holds item count"),
            _link("cart_helper", "card_desk", "Order total to charge"),
            _link("card_desk", "stock_vault", "Marks order paid"),
            _link("stock_vault", "warehouse_team", "Packing slip"),
            _link("warehouse_team", "shipping_van", "Labeled box"),
            _link("shipping_van", "eta_clock", "Transit progress"),
            _link("cart_helper", "receipt_mail", "Tracking confirmation"),
            _link("receipt_mail", "shopper", "Inbox tracking email"),
        ],
        "chapters": [
            _chapter("Filling the Basket", "A shopper browses the website and heads to checkout.", "arrives", ["shopper", "store_site", "cart_helper"]),
            _chapter("Holding Stock", "The stock book checks shelf counts so two buyers never claim the last item.", "checks", ["cart_helper", "stock_vault"]),
            _chapter("Safe Card Payment", "Payment clears cleanly and locks in the shopper's order.", "pays", ["cart_helper", "card_desk", "stock_vault"]),
            _chapter("Packing the Box", "The warehouse team grabs the items, boxes them up, and saves the label.", "stores", ["stock_vault", "warehouse_team"]),
            _chapter("Parcel on the Road", "The delivery van heads out while the clock predicts the arrival window.", "delivers", ["warehouse_team", "shipping_van", "eta_clock"]),
            _chapter("Inbox Tracking Link", "An email alert shares the live tracking number with the buyer.", "notifies", ["receipt_mail", "shopper"]),
        ],
    }


def _recipe_clinic_booking() -> dict[str, Any]:
    return {
        "title": "How a Clinic Visit Gets Booked and Cared For",
        "narrative_shape": "hub",
        "actors": [
            _actor("patient", "Clinic Patient", "person", "Needs a checkup and wants a convenient morning slot."),
            _actor("booking_phone", "Clinic Phone App", "phone", "Shows open doctor times and lets patients confirm in taps."),
            _actor("front_desk", "Booking Coordinator", "team", "Welcomes arrivals, verifies forms, and keeps rooms running smoothly."),
            _actor("slot_brain", "Schedule Matcher", "brain", "Pairs patient needs with doctors who have open rooms."),
            _actor("doctor_clock", "Appointment Calendar", "clock", "Locks in the 20-minute visit so nothing double-books."),
            _actor("chart_vault", "Medical Chart Vault", "vault", "Safely holds allergy notes, history, and visit summaries."),
            _actor("reminder_bell", "Visit Reminders", "message", "Sends a friendly text the day before so nobody forgets."),
            _actor("copay_desk", "Copay Counter", "payment", "Handles insurance copay or receipt cleanly before leaving."),
            _actor("lab_delivery", "Prescription Sender", "delivery", "Sends medicine orders straight to the neighborhood pharmacy."),
        ],
        "links": [
            _link("patient", "booking_phone", "Picks symptom and time"),
            _link("booking_phone", "slot_brain", "Requested visit slot"),
            _link("slot_brain", "doctor_clock", "Reserves 20-minute opening"),
            _link("slot_brain", "reminder_bell", "Schedules day-before text"),
            _link("reminder_bell", "patient", "Appointment reminder"),
            _link("patient", "front_desk", "Checks in on arrival"),
            _link("front_desk", "chart_vault", "Opens patient history"),
            _link("front_desk", "copay_desk", "Collects visit copay"),
            _link("chart_vault", "lab_delivery", "Sends prescription"),
        ],
        "chapters": [
            _chapter("Picking a Time", "A patient opens the clinic app and chooses a morning visit.", "arrives", ["patient", "booking_phone", "slot_brain"]),
            _chapter("Locking the Calendar", "The matcher checks doctor availability and holds the time slot.", "checks", ["slot_brain", "doctor_clock"]),
            _chapter("Friendly Text Nudge", "A gentle reminder arrives the afternoon before the visit.", "notifies", ["reminder_bell", "patient"]),
            _chapter("Check-In & Chart", "The front desk welcomes the patient and opens their private health chart.", "stores", ["patient", "front_desk", "chart_vault"]),
            _chapter("Copay & Follow-Up", "The visit wraps up with copay settlement and pharmacy delivery.", "pays", ["front_desk", "copay_desk", "lab_delivery"]),
        ],
    }


def _recipe_school_courses() -> dict[str, Any]:
    return {
        "title": "How an Online Course Guides Every Lesson",
        "narrative_shape": "city_blocks",
        "actors": [
            _actor("student", "Course Student", "person", "Watches lessons, turns in homework, and tracks progress."),
            _actor("class_site", "Class Website", "website", "Shows weekly modules, videos, and upcoming due dates."),
            _actor("lesson_guide", "Learning Guide", "brain", "Unlocks the next lesson as soon as today's topic finishes."),
            _actor("due_clock", "Assignment Calendar", "clock", "Marks quiz deadlines and weekly office-hour times."),
            _actor("work_vault", "Gradebook Vault", "vault", "Saves submitted essays, scores, and completed badges."),
            _actor("teacher_team", "Teachers & Mentors", "team", "Reads tricky assignments and writes encouraging feedback."),
            _actor("tuition_desk", "Enrollment Desk", "payment", "Handles course registration or scholarship passes."),
            _actor("class_chat", "Study Messages", "message", "Alerts students when grades are ready or live sessions start."),
            _actor("cert_delivery", "Certificate Mailer", "delivery", "Sends a printable diploma when all modules finish."),
        ],
        "links": [
            _link("student", "class_site", "Joins class and opens lesson"),
            _link("class_site", "tuition_desk", "Confirms enrollment"),
            _link("class_site", "lesson_guide", "Requests today's module"),
            _link("lesson_guide", "due_clock", "Checks assignment deadlines"),
            _link("student", "work_vault", "Uploads completed homework"),
            _link("work_vault", "teacher_team", "Hands work to teacher"),
            _link("teacher_team", "class_chat", "Posts helpful feedback"),
            _link("class_chat", "student", "Grade ready notification"),
            _link("work_vault", "cert_delivery", "Issues final diploma"),
        ],
        "chapters": [
            _chapter("Joining Class", "A new student signs up at the enrollment desk and opens the site.", "pays", ["student", "tuition_desk", "class_site"]),
            _chapter("Today's Lesson", "The learning guide opens today's video and highlights the deadline clock.", "arrives", ["class_site", "lesson_guide", "due_clock"]),
            _chapter("Turning In Work", "The student uploads their homework into the gradebook vault.", "stores", ["student", "work_vault"]),
            _chapter("Teacher Sign-Off", "A mentor reviews the work and approves the next module.", "approves", ["work_vault", "teacher_team"]),
            _chapter("Diploma Sent", "Once the last chapter clears, the final certificate arrives by alert and mail.", "delivers", ["teacher_team", "class_chat", "cert_delivery"]),
        ],
    }


def _recipe_ride_booking() -> dict[str, Any]:
    return {
        "title": "How a City Ride Matches and Arrives",
        "narrative_shape": "journey",
        "actors": [
            _actor("rider", "City Rider", "person", "Stands outside needing a safe lift across town."),
            _actor("rider_phone", "Rider Phone", "phone", "Pins pickup spot and shows upfront fare before booking."),
            _actor("match_brain", "Ride Matcher", "brain", "Finds the closest free driver and calculates the best route."),
            _actor("fare_clock", "Trip Timer", "clock", "Estimates minutes away and watches road speeds."),
            _actor("driver_van", "Driver Car", "delivery", "Heads toward the pickup corner and drives safely to drop-off."),
            _actor("driver_phone", "Driver Screen", "phone", "Rings with the new ride offer and turn directions."),
            _actor("safety_team", "Safety Desk", "team", "Keeps emergency help ready if a route stops unexpectedly."),
            _actor("trip_vault", "Trip History Book", "vault", "Logs route distance, time, and completed receipt."),
            _actor("card_pay", "Auto Fare Pay", "payment", "Settles the trip fare automatically when the door opens."),
            _actor("ride_alert", "Pickup Alerts", "message", "Tells the rider when the driver is one minute away."),
        ],
        "links": [
            _link("rider", "rider_phone", "Sets destination pin"),
            _link("rider_phone", "match_brain", "Pickup spot and drop-off"),
            _link("match_brain", "fare_clock", "Route estimate"),
            _link("match_brain", "driver_phone", "Ride invitation"),
            _link("driver_phone", "driver_van", "Navigation path"),
            _link("driver_van", "ride_alert", "Arriving outside"),
            _link("ride_alert", "rider", "Car is waiting text"),
            _link("driver_van", "safety_team", "Live route check"),
            _link("driver_van", "card_pay", "Trip finished"),
            _link("card_pay", "trip_vault", "Receipt stored"),
        ],
        "chapters": [
            _chapter("Dropping the Pin", "A rider picks a destination on their phone and requests a car.", "arrives", ["rider", "rider_phone", "match_brain"]),
            _chapter("Checking Closest Cars", "The matcher checks travel times and offers the trip to the nearest driver.", "checks", ["match_brain", "fare_clock", "driver_phone"]),
            _chapter("Curbside Arrival", "The driver pulls up and sends an arrival alert to the rider's phone.", "notifies", ["driver_van", "ride_alert", "rider"]),
            _chapter("Lost Signal Recovery", "If the map drops for a moment, the safety desk checks in and restores tracking.", "recovers", ["driver_van", "safety_team"]),
            _chapter("Smooth Drop-Off", "At the destination, fare settles cleanly and the trip receipt saves to history.", "pays", ["driver_van", "card_pay", "trip_vault"]),
        ],
    }


def _recipe_event_tickets() -> dict[str, Any]:
    return {
        "title": "How Event Tickets Sell Without Double-Booking",
        "narrative_shape": "hub",
        "actors": [
            _actor("fan", "Concert Fan", "person", "Excited to grab two great seats before they sell out."),
            _actor("ticket_site", "Ticket Website", "website", "Shows the venue seat chart and green open spots."),
            _actor("queue_clock", "Wait Line & Hold Timer", "clock", "Counts visitors fairly in line and holds picked seats for 8 minutes."),
            _actor("seat_brain", "Seat Lock Helper", "brain", "Makes sure only one person can hold row G seat 4 at a time."),
            _actor("venue_shop", "Box Office Vault", "vault", "Holds the official master list of sold and free seats."),
            _actor("pay_counter", "Ticket Checkout", "payment", "Processes the ticket payment before the hold timer expires."),
            _actor("pass_delivery", "QR Ticket Pass", "delivery", "Generates a scannable mobile pass for entry night."),
            _actor("gate_team", "Venue Gate Crew", "team", "Scans passes at the doors to welcome genuine ticket holders."),
            _actor("fan_mail", "Confirmation Text", "message", "Sends pass links and showtime reminders right after buying."),
        ],
        "links": [
            _link("fan", "ticket_site", "Picks two seats"),
            _link("ticket_site", "queue_clock", "Enters fair wait line"),
            _link("queue_clock", "seat_brain", "Requests 8-minute hold"),
            _link("seat_brain", "venue_shop", "Locks seats temporarily"),
            _link("seat_brain", "pay_counter", "Sends held total"),
            _link("pay_counter", "venue_shop", "Marks seats sold"),
            _link("venue_shop", "pass_delivery", "Creates entry pass"),
            _link("pass_delivery", "fan_mail", "Sends mobile pass"),
            _link("fan_mail", "fan", "Pass arrives on phone"),
            _link("fan", "gate_team", "Scans pass at door"),
        ],
        "chapters": [
            _chapter("Joining the Line", "Fans open the ticket site and enter a fair timed waiting room.", "arrives", ["fan", "ticket_site", "queue_clock"]),
            _chapter("Holding Two Seats", "The seat helper locks chosen seats on the venue chart for eight minutes.", "checks", ["queue_clock", "seat_brain", "venue_shop"]),
            _chapter("Time Runs Out Hiccup", "If the timer expires before checkout finishes, held seats return to the pool.", "fails", ["queue_clock", "seat_brain"]),
            _chapter("Fast Ticket Purchase", "Payment succeeds and marks the two seats permanently sold.", "pays", ["seat_brain", "pay_counter", "venue_shop"]),
            _chapter("Night-Of Door Scan", "Mobile passes land via message and scan cleanly with the door crew.", "delivers", ["pass_delivery", "fan_mail", "gate_team"]),
        ],
    }


def _recipe_approvals() -> dict[str, Any]:
    return {
        "title": "How a Team Request Gets Reviewed and Signed Off",
        "narrative_shape": "journey",
        "actors": [
            _actor("requester", "Team Member", "person", "Submits a purchase or leave request with helpful notes."),
            _actor("intake_site", "Request Form", "website", "Collects amount, reason, and attached quotes clearly."),
            _actor("rule_brain", "Policy Helper", "brain", "Checks spending rules and routes the request to the right person."),
            _actor("sla_clock", "Review Timer", "clock", "Nudges reviewers if a request waits longer than two days."),
            _actor("file_vault", "Records Cabinet", "vault", "Keeps attached receipts and every approval stamp permanently."),
            _actor("manager_team", "Review Managers", "team", "Reads details, asks questions if needed, and gives sign-off."),
            _actor("payout_desk", "Finance Payout", "payment", "Releases budget or reimbursement once approved."),
            _actor("status_ping", "Status Alerts", "message", "Tells everyone when a form is opened, approved, or paid."),
        ],
        "links": [
            _link("requester", "intake_site", "Fills request details"),
            _link("intake_site", "file_vault", "Stores supporting receipt"),
            _link("intake_site", "rule_brain", "Submits for review"),
            _link("rule_brain", "sla_clock", "Starts review clock"),
            _link("rule_brain", "manager_team", "Routes to right manager"),
            _link("manager_team", "file_vault", "Logs decision"),
            _link("manager_team", "payout_desk", "Authorizes payment"),
            _link("manager_team", "status_ping", "Sends update"),
            _link("status_ping", "requester", "Approval email"),
        ],
        "chapters": [
            _chapter("Sending the Request", "A team member fills the form and attaches supporting receipts.", "arrives", ["requester", "intake_site", "file_vault"]),
            _chapter("Checking Rules", "The policy helper verifies details and starts the review clock.", "checks", ["intake_site", "rule_brain", "sla_clock"]),
            _chapter("Manager Sign-Off", "A reviewer inspects the request and gives formal sign-off.", "approves", ["rule_brain", "manager_team", "file_vault"]),
            _chapter("Releasing Budget", "Finance settles the approved payment cleanly from records.", "pays", ["manager_team", "payout_desk"]),
            _chapter("Everyone Informed", "Friendly status messages confirm the request is complete.", "notifies", ["status_ping", "requester"]),
        ],
    }


def _extract_topic_phrase(prompt: str) -> str:
    raw_words = re.findall(r"[a-zA-Z0-9']+", prompt or "")
    meaningful = [w for w in raw_words if w.lower() not in _STOPWORDS and len(w) > 2]
    picked = meaningful[:4]
    if not picked:
        return "Everyday App"
    return " ".join(w.capitalize() for w in picked)


def _recipe_contextual(prompt: str) -> dict[str, Any]:
    topic = _extract_topic_phrase(prompt)
    short_topic = " ".join(topic.split()[:2]) or "Project"
    shape = "hub" if _has_word(prompt.lower(), ("hub", "dashboard", "portal", "workspace", "network")) else "journey"

    return {
        "title": f"How {topic} Works Step by Step",
        "narrative_shape": shape,
        "actors": [
            _actor("visitor", f"{short_topic} Member", "person", f"Opens {short_topic.lower()} and starts a new activity."),
            _actor("front_app", f"{short_topic} App", "phone", "Greets the member with clear buttons and live status."),
            _actor("guide_brain", f"{short_topic} Coordinator", "brain", "Checks rules, prepares the next step, and keeps everything tidy."),
            _actor("main_desk", f"{short_topic} Counter", "shop", "Brings together items, choices, and confirmations."),
            _actor("safety_clock", "Progress Timer", "clock", "Watches for slow steps so nobody gets left waiting."),
            _actor("main_vault", f"{short_topic} Record Book", "vault", "Safely remembers every entry and keeps history intact."),
            _actor("care_team", "Helper Team", "team", "Steps in for manual reviews or special questions."),
            _actor("ping_bell", "Updates & Alerts", "message", "Sends clear messages whenever something changes."),
            _actor("finish_box", "Finished Delivery", "delivery", "Hands over the completed result cleanly to the member."),
        ],
        "links": [
            _link("visitor", "front_app", "Starts request"),
            _link("front_app", "guide_brain", "Member details"),
            _link("guide_brain", "main_desk", "Prepared action"),
            _link("guide_brain", "safety_clock", "Starts progress check"),
            _link("main_desk", "main_vault", "Saves clean entry"),
            _link("main_desk", "care_team", "Sends edge cases"),
            _link("care_team", "main_vault", "Updates verified record"),
            _link("main_vault", "finish_box", "Releases final outcome"),
            _link("finish_box", "ping_bell", "Completion update"),
            _link("ping_bell", "visitor", "Notification sent"),
        ],
        "chapters": [
            _chapter("Getting Started", f"A member opens the {short_topic.lower()} app and starts their request.", "arrives", ["visitor", "front_app", "guide_brain"]),
            _chapter("Quick Checks", "The coordinator checks details and starts the progress timer.", "checks", ["guide_brain", "main_desk", "safety_clock"]),
            _chapter("Saving Safely", "Important details are written neatly into the record book.", "stores", ["main_desk", "main_vault"]),
            _chapter("Team Review", "If a special question comes up, the helper team steps in to sign off.", "approves", ["main_desk", "care_team", "main_vault"]),
            _chapter("Final Handoff", "The finished outcome is handed over cleanly with a friendly alert.", "delivers", ["finish_box", "ping_bell", "visitor"]),
        ],
    }


def match_story_vertical(prompt: str, answers: dict[str, Any] | None = None) -> str:
    text = (prompt or "").strip().lower()
    building = str((answers or {}).get("building") or "").strip().lower()

    if _has_word(text, ("food", "dinner", "lunch", "meal", "restaurant", "kitchen", "takeout", "courier", "pizza", "grocery")):
        return "food_delivery"
    if building == "online_store" or _has_word(text, ("store", "shop", "ecommerce", "cart", "checkout", "merchandise", "warehouse", "retail")):
        return "online_store"
    if _has_word(text, ("clinic", "doctor", "patient", "hospital", "appointment", "medical", "health", "dentist", "telehealth", "pharmacy")):
        return "clinic_booking"
    if _has_word(text, ("school", "course", "student", "teacher", "classroom", "homework", "quiz", "lesson", "tutor", "campus", "learning")):
        return "school_courses"
    if _has_word(text, ("ride", "taxi", "cab", "driver", "passenger", "commute", "trip", "carpool", "shuttle")):
        return "ride_booking"
    if _has_word(text, ("ticket", "tickets", "concert", "event", "seat", "seats", "stadium", "festival", "cinema", "theater")):
        return "event_tickets"
    if building == "approval_workflow" or _has_word(text, ("approval", "approvals", "expense", "claim", "permit", "leave", "procurement", "onboarding", "signoff")):
        return "approvals"
    return "contextual"


def build_local_story(prompt: str, answers: dict[str, Any] | None = None) -> StorySpec:
    """Deterministically build and validate a complete plain-English StorySpec with zero API keys."""
    vertical = match_story_vertical(prompt, answers)
    builders = {
        "food_delivery": _recipe_food_delivery,
        "online_store": _recipe_online_store,
        "clinic_booking": _recipe_clinic_booking,
        "school_courses": _recipe_school_courses,
        "ride_booking": _recipe_ride_booking,
        "event_tickets": _recipe_event_tickets,
        "approvals": _recipe_approvals,
    }
    raw = builders[vertical]() if vertical in builders else _recipe_contextual(prompt)

    custom_title = str((answers or {}).get("title") or "").strip()
    if custom_title and len(custom_title) >= 3:
        raw["title"] = custom_title

    spec, errors = validate_story(raw)
    if spec is None:
        # Defensive fallback should never fire on static recipes, but guarantees contract
        fallback_raw = _recipe_contextual("Everyday Workflow")
        spec, errors2 = validate_story(fallback_raw)
        if spec is None:
            raise ValueError(f"Built-in story recipe invalid: {errors}; {errors2}")
    return spec
