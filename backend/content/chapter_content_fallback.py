"""Rich offline chapter study material when Llama is unavailable or returns thin placeholders."""

from __future__ import annotations

import re
import urllib.parse
from typing import Any

from curriculum.chapter_outlines import OUTLINES_BY_NAME

MIN_PER_TAB = 5

# Curated NCERT-aligned intros (title case-insensitive match key = lowercase stripped title)
CURATED_CHAPTERS: dict[tuple[str, str], dict[str, Any]] = {
    (
        "physics",
        "physical world and measurement",
    ): {
        "summary": (
            "Introduces the scope of physics, fundamental forces, and the International System of "
            "Units (SI). Measurement precision, dimensions, and error analysis form the toolkit for "
            "every later mechanics and electromagnetism problem."
        ),
        "subtopics": [
            "Scope and excitement of physics; fundamental forces (gravitational, electromagnetic, strong, weak)",
            "Nature of physical laws; reductionism and unification",
            "SI base and derived units; system of units (CGS, MKS, SI)",
            "Measurement of length, mass, and time; parallax and significant figures",
            "Dimensions of physical quantities; dimensional analysis and its uses",
            "Limitations of dimensional analysis",
            "Accuracy, precision, and errors (absolute, relative, percentage)",
            "Propagation of errors in arithmetic operations",
        ],
        "definitions": [
            ("Parallax", "The apparent shift in position of an object when viewed from two different lines of sight."),
            ("Significant figures", "Digits in a measured value that are known with certainty plus one uncertain digit."),
            ("Dimensional formula", "Expression showing how a physical quantity depends on base quantities M, L, T, A, K, mol, cd."),
        ],
        "formulas": [
            "Absolute error: Δa = |a_measured − a_true| (same unit as quantity)",
            "Relative error: δa = Δa / a ; Percentage error = (Δa / a) × 100%",
            "Sum/difference (Z = A ± B): ΔZ = ΔA + ΔB (maximum error adds)",
            "Product/quotient (Z = A × B or A/B): (ΔZ/Z)_max ≈ (ΔA/A) + (ΔB/B)",
            "Power (Z = A^n): (ΔZ/Z)_max ≈ |n| · (ΔA/A)",
            "Dimensional homogeneity: both sides of a physical equation must have identical dimensions",
            "Dimensional formula examples: velocity [M⁰L¹T⁻¹], force [MLT⁻²], pressure [ML⁻¹T⁻²]",
            "Rules: only quantities with same dimensions can be added; products/quotients follow dimension algebra",
        ],
        "exam_focus": [
            "Convert units and check dimensional consistency of equations.",
            "Estimate least count and combine errors in lab-style numericals.",
            "1–2 marker questions on fundamental forces and scope of physics.",
        ],
    },
    (
        "mathematics",
        "sets",
    ): {
        "summary": (
            "Sets formalize how we group objects in mathematics. You learn roster and set-builder "
            "notation, types of sets, and operations (union, intersection, complement, difference) "
            "with Venn diagrams—used throughout Class 11–12 algebra and probability."
        ),
        "subtopics": [
            "Sets and their representations (roster and set-builder)",
            "Empty set, finite and infinite sets, equal and equivalent sets",
            "Subsets, power set, intervals on the real line",
            "Universal set, Venn diagrams",
            "Union, intersection, difference, complement",
            "De Morgan's laws and practical counting problems",
        ],
        "definitions": [
            ("Set", "A well-defined collection of distinct objects called elements."),
            ("Subset A ⊆ B", "Every element of A is also an element of B."),
            ("Power set P(A)", "The set of all subsets of A; if |A| = n then |P(A)| = 2^n."),
        ],
        "formulas": [
            "n(A ∪ B) = n(A) + n(B) − n(A ∩ B)",
            "n(A′) = n(U) − n(A) for finite universal set U",
            "De Morgan: (A ∪ B)′ = A′ ∩ B′ and (A ∩ B)′ = A′ ∪ B′",
            "|P(A)| = 2^n when A has n elements",
        ],
        "exam_focus": [
            "Represent sets in roster and set-builder form from word problems.",
            "Prove subset relations and simplify expressions using Venn diagrams.",
            "Apply De Morgan's laws in 3-mark verification questions.",
        ],
    },
}

_FORMULA_HINTS: list[tuple[str, list[str]]] = [
    (
        "physical world and measurement",
        [
            "Percentage error = (Δa/a)×100%",
            "ΔZ = ΔA + ΔB for Z = A ± B",
            "(ΔZ/Z)_max ≈ (ΔA/A) + (ΔB/B) for Z = AB or A/B",
        ],
    ),
    (
        "kinematic",
        [
            "v = u + at",
            "s = ut + ½at²",
            "v² = u² + 2as",
            "v_avg = (u + v)/2 (uniform acceleration)",
            "a = Δv / Δt",
        ],
    ),
    (
        "laws of motion",
        [
            "F = ma (Newton's second law)",
            "F₁₂ = −F₂₁ (action–reaction)",
            "f_s ≤ μ_s N ; f_k = μ_k N",
            "Linear momentum p = mv ; F = Δp/Δt",
        ],
    ),
    (
        "work, energy",
        [
            "W = F·s cos θ",
            "K = ½mv²",
            "U_gravity = mgh (near Earth)",
            "W_nc = ΔK + ΔU (work–energy theorem)",
        ],
    ),
    (
        "gravitation",
        [
            "F = G m₁m₂ / r²",
            "g = GM/R² (at surface)",
            "V = −GM/r (gravitational potential)",
            "v_orbit = √(GM/r)",
        ],
    ),
    (
        "thermodynamic",
        [
            "ΔU = Q − W (first law, chemistry sign convention)",
            "PV = nRT",
            "γ = C_p / C_v",
        ],
    ),
    (
        "trigonometric",
        [
            "sin²θ + cos²θ = 1",
            "1 + tan²θ = sec²θ",
            "sin(A±B), cos(A±B) identities",
        ],
    ),
    (
        "complex number",
        [
            "z = x + iy ; |z| = √(x² + y²)",
            "z = r(cos θ + i sin θ) = re^(iθ)",
            "e^(iθ) = cos θ + i sin θ",
        ],
    ),
    (
        "derivative",
        [
            "f′(x) = lim[h→0] (f(x+h)−f(x))/h",
            "d/dx (x^n) = nx^(n−1)",
            "(uv)′ = u′v + uv′",
        ],
    ),
    (
        "probability",
        [
            "P(A∪B) = P(A) + P(B) − P(A∩B)",
            "P(A|B) = P(A∩B) / P(B)",
            "Var(X) = E(X²) − [E(X)]²",
        ],
    ),
]

_TOPIC_HINTS: list[tuple[str, list[str]]] = [
    ("kinematic", ["Position-time graphs", "Uniform and non-uniform motion", "Equations of motion", "Relative velocity"]),
    ("laws of motion", ["Newton's three laws", "Free-body diagrams", "Friction (static and kinetic)", "Circular motion basics"]),
    ("gravitation", ["Universal law of gravitation", "g and G", "Gravitational potential energy", "Kepler's laws overview"]),
    ("thermodynamic", ["Zeroth and first law", "Heat and work", "Isothermal and adiabatic processes", "Reversible vs irreversible"]),
    ("equilibrium", ["Law of mass action", "Kp and Kc", "Le Chatelier's principle", "Ionic equilibrium (pH, buffers)"]),
    ("structure of atom", ["Bohr model", "Quantum numbers", "Orbitals and aufbau", "Electronic configuration"]),
    ("organic", ["IUPAC nomenclature", "Inductive and resonance effects", "Reaction mechanisms overview"]),
    ("cell", ["Cell theory", "Prokaryotic vs eukaryotic", "Cell organelles and functions", "Cell membrane transport"]),
    ("trigonometric", ["Radians and degrees", "Unit circle", "Identities and graphs", "Trigonometric equations"]),
    ("complex number", ["Algebra of complex numbers", "Argand plane", "Modulus and argument", "Quadratic equations in C"]),
    ("derivative", ["First principle of derivative", "Standard rules", "Chain rule applications", "Tangent and rate problems"]),
    ("probability", ["Sample space and events", "Addition and multiplication rules", "Conditional probability", "Bayes' theorem intro"]),
    ("set", ["Sets and types", "Operations on sets", "Venn diagrams", "Cartesian product"]),
]


def _ctx(chapter) -> dict[str, Any]:
    subject = chapter.subject
    cb = subject.class_board
    return {
        "subject_name": subject.name,
        "subject_type": subject.subject_type,
        "class_name": cb.class_level.name,
        "class_num": cb.class_level.number,
        "board_name": cb.board.name,
        "chapter_title": chapter.title,
        "chapter_number": chapter.chapter_number,
    }


def _search_url(query: str) -> str:
    return f"https://www.google.com/search?q={urllib.parse.quote(query[:120])}"


def _norm_title(title: str) -> str:
    return re.sub(r"\s+", " ", (title or "").strip().lower())


def _infer_subtopics(subject_name: str, chapter_title: str) -> list[str]:
    key = (_norm_title(subject_name), _norm_title(chapter_title))
    curated = CURATED_CHAPTERS.get(key)
    if curated:
        return list(curated["subtopics"])

    title_low = _norm_title(chapter_title)
    for needle, items in _TOPIC_HINTS:
        if needle in title_low:
            return items

    outline = OUTLINES_BY_NAME.get(subject_name) or []
    if outline:
        try:
            idx = next(i for i, t in enumerate(outline) if _norm_title(t) == title_low)
        except StopIteration:
            idx = None
        neighbours: list[str] = []
        if idx is not None:
            if idx > 0:
                neighbours.append(f"Builds on: {outline[idx - 1]}")
            if idx + 1 < len(outline):
                neighbours.append(f"Leads to: {outline[idx + 1]}")

        return [
            f"Core concepts and definitions in «{chapter_title}»",
            f"NCERT/CBSE-style worked examples for {subject_name}",
            "Typical 3-mark and 5-mark board question patterns",
            "Common misconceptions students must avoid",
            *neighbours,
        ]

    return [
        f"Key definitions and terminology for {chapter_title}",
        f"Worked examples aligned with {subject_name} Class syllabus",
        "Skill practice: recall, application, and reasoning",
        "Connections to previous chapters and board exam trends",
    ]


def _curated_extra(subject_name: str, chapter_title: str) -> dict[str, Any]:
    key = (_norm_title(subject_name), _norm_title(chapter_title))
    return CURATED_CHAPTERS.get(key, {})


def _infer_formulas(subject_name: str, chapter_title: str, curated: dict[str, Any]) -> list[str]:
    if curated.get("formulas"):
        return list(curated["formulas"])
    title_low = _norm_title(chapter_title)
    for needle, items in _FORMULA_HINTS:
        if needle in title_low:
            return list(items)
    subj = (subject_name or "").lower()
    if "math" in subj or subj == "physics" or subj == "chemistry":
        return [
            f"Write every standard relation from «{chapter_title}» with symbols defined and SI units.",
            "Check dimensional consistency before using any derived formula.",
        ]
    return []


def _format_formulas_section(formulas: list[str]) -> str:
    if not formulas:
        return ""
    lines = ["**Important formulas (must know):**", ""]
    for i, f in enumerate(formulas, start=1):
        lines.append(f"{i}. {f}")
    return "\n".join(lines)


def _format_formula_block_body(formulas: list[str], ctx: dict[str, Any]) -> str:
    if not formulas:
        return (
            f"Extract every formula from NCERT for «{ctx['chapter_title']}». "
            "For each: write the relation, define symbols, state SI units, and note when it applies."
        )
    lines = [
        f"Board-exam formula sheet — {ctx['chapter_title']} ({ctx['subject_name']}, Class {ctx['class_num']})",
        "",
        "Memorize these with correct units and conditions:",
        "",
    ]
    for row in formulas:
        lines.append(f"• **{row}**")
    lines.extend(
        [
            "",
            "**How to use in numericals**",
            "1. Write the given data with units.",
            "2. Pick the formula that matches unknowns.",
            "3. Substitute and cancel units; box the final answer with unit.",
        ]
    )
    return "\n".join(lines)


def chapter_has_curated_brief(chapter) -> bool:
    ctx = _ctx(chapter)
    return bool(_curated_extra(ctx["subject_name"], ctx["chapter_title"]))


def _block_text(block) -> str:
    if isinstance(block, dict):
        return f"{block.get('title', '')} {block.get('body', '')}"
    return f"{getattr(block, 'title', '')} {getattr(block, 'body', '')}"


def content_is_placeholder(blocks) -> bool:
    """Detect generic one-size-fits-all blocks that should be replaced."""
    if not blocks:
        return True
    combined = " ".join(_block_text(b) for b in blocks).lower()
    markers = (
        "examiners repeat every year",
        "study definitions, worked examples, and exam-style problems aligned",
        "scope: what students must know under",
        "overview:",
    )
    hits = sum(1 for m in markers if m in combined)
    if hits >= 2 or (hits >= 1 and len(combined) < 900):
        return True
    # Older rich overviews without an inline formula list should refresh
    if "important formulas (must know)" not in combined and any(
        t in combined for t in ("physics", "chemistry", "mathematics", "maths")
    ):
        has_formula_block = any(
            (b.get("content_type") if isinstance(b, dict) else getattr(b, "content_type", ""))
            == "formula"
            for b in blocks
        )
        if has_formula_block:
            formula_bodies = [
                _block_text(b)
                for b in blocks
                if (b.get("content_type") if isinstance(b, dict) else getattr(b, "content_type", ""))
                == "formula"
            ]
            if formula_bodies and "=" not in formula_bodies[0]:
                return True
        elif "syllabus overview" in combined:
            return True
    return False


def _overview_body(
    ctx: dict[str, Any],
    subtopics: list[str],
    curated: dict[str, Any],
    formulas: list[str],
) -> str:
    title = ctx["chapter_title"]
    subject = ctx["subject_name"]
    board = ctx["board_name"]
    cls = ctx["class_num"]
    summary = curated.get("summary") or (
        f"This unit covers «{title}» in {subject} for Class {cls} ({board}). "
        f"Master the ideas below before attempting numericals and previous-year questions."
    )
    lines = [
        f"**{title}** — Class {cls} · {board} · {subject}",
        "",
        summary,
        "",
        "**After this chapter you should be able to:**",
    ]
    for i, item in enumerate(subtopics[:6], start=1):
        lines.append(f"{i}. {item}")

    formula_section = _format_formulas_section(formulas)
    if formula_section:
        lines.extend(["", formula_section])
        lines.append("")
        lines.append("_Full formula sheet with usage steps is in the next card below._")

    lines.extend(
        [
            "",
            "**How to study this chapter effectively**",
            "- Read NCERT once for language the board expects in definitions.",
            "- Learn the important formulas above by heart (symbols + units + when to use).",
            "- Solve at least 5 board-style questions mixing direct theory and application.",
            "- Revisit mistakes after checking the marking scheme wording.",
        ]
    )
    return "\n".join(lines)


def build_fallback_chapter_payload(chapter, *, minimum: int = MIN_PER_TAB) -> dict[str, list[dict[str, Any]]]:
    ctx = _ctx(chapter)
    curated = _curated_extra(ctx["subject_name"], ctx["chapter_title"])
    subtopics = _infer_subtopics(ctx["subject_name"], ctx["chapter_title"])
    formulas = _infer_formulas(ctx["subject_name"], ctx["chapter_title"], curated)

    blocks: list[dict[str, Any]] = [
        {
            "content_type": "explanation",
            "title": f"{ctx['chapter_title']}: syllabus overview & objectives",
            "body": _overview_body(ctx, subtopics, curated, formulas),
            "order": 1,
        },
        {
            "content_type": "formula",
            "title": f"Important formulas — {ctx['chapter_title']}",
            "body": _format_formula_block_body(formulas, ctx),
            "order": 2,
        },
        {
            "content_type": "key_point",
            "title": f"Must-know points — {ctx['chapter_title']}",
            "body": "\n".join(f"- {s}" for s in subtopics),
            "order": 3,
        },
    ]

    definitions = curated.get("definitions") or []
    if definitions:
        def_body = "\n\n".join(f"**{name}:** {desc}" for name, desc in definitions[:5])
    else:
        def_body = (
            f"Collect board-standard definitions for every new term in «{ctx['chapter_title']}». "
            f"Underline keywords examiners look for (e.g. «only if», «rate of», «conserved»)."
        )
    blocks.append(
        {
            "content_type": "definition",
            "title": "Definitions to memorize verbatim",
            "body": def_body,
            "order": 4,
        }
    )

    exam_focus = curated.get("exam_focus") or [
        f"Expect direct theory from «{ctx['chapter_title']}» in 1–3 mark questions.",
        "Long answers often combine two subtopics—practice structured 5-mark layouts.",
        "Revise common pitfalls before attempting sample papers.",
    ]
    blocks.append(
        {
            "content_type": "example",
            "title": "Board exam focus",
            "body": "\n".join(f"- {item}" for item in exam_focus),
            "order": 5,
        }
    )
    blocks.append(
        {
            "content_type": "summary",
            "title": f"Quick revision — {ctx['chapter_title']}",
            "body": (
                f"Re-check: definitions, diagrams, and representative numerical from {ctx['chapter_title']}. "
                f"Link ideas to other {ctx['subject_name']} units in Class {ctx['class_num']} before moving on."
            ),
            "order": 6,
        }
    )

    query_base = f"{ctx['board_name']} Class {ctx['class_num']} {ctx['subject_name']} {ctx['chapter_title']}"
    resources: list[dict[str, Any]] = [
        {
            "resource_type": "pdf",
            "title": f"NCERT {ctx['subject_name']} — {ctx['chapter_title']}",
            "description": "Official textbook chapter (PDF) for concept clarity and exact wording.",
            "url": _search_url(f"NCERT PDF Class {ctx['class_num']} {ctx['subject_name']} {ctx['chapter_title']}"),
            "icon": "📕",
            "order": 1,
        },
        {
            "resource_type": "video",
            "title": f"Video explanation: {ctx['chapter_title']}",
            "description": "Visual walkthrough of core ideas and solved examples.",
            "url": _search_url(query_base + " lecture"),
            "icon": "▶️",
            "order": 2,
        },
        {
            "resource_type": "worksheet",
            "title": "Practice worksheet",
            "description": "Mixed difficulty questions for self-check after reading.",
            "url": _search_url(query_base + " worksheet questions"),
            "icon": "📝",
            "order": 3,
        },
        {
            "resource_type": "website",
            "title": f"Previous years — {ctx['chapter_title']}",
            "description": "Collection of board-style questions tagged to this unit.",
            "url": _search_url(query_base + " previous year questions"),
            "icon": "📄",
            "order": 4,
        },
        {
            "resource_type": "animation",
            "title": "Interactive concept visual",
            "description": "Simulation or animation for intuition (where applicable).",
            "url": _search_url(query_base + " simulation animation"),
            "icon": "🔬",
            "order": 5,
        },
    ]

    questions: list[dict[str, Any]] = [
        {
            "question_type": "mcq",
            "difficulty": "easy",
            "text": f"Which learning goal best matches the unit «{ctx['chapter_title']}» in {ctx['subject_name']}?",
            "options": [
                subtopics[0][:80],
                "Unrelated historical dates only",
                "Pure grammar without concepts",
                "Only lab equipment names",
            ],
            "correct_answer": "0",
            "explanation": f"The chapter centres on: {subtopics[0]}.",
            "xp_reward": 10,
        },
        {
            "question_type": "fill_blank",
            "difficulty": "medium",
            "text": f"In {ctx['subject_name']}, students study «{ctx['chapter_title']}» in Class {ctx['class_num']} under the __________ board pattern.",
            "options": [],
            "correct_answer": ctx["board_name"],
            "explanation": "Your profile board determines sample paper and marking scheme style.",
            "xp_reward": 12,
        },
        {
            "question_type": "assertion_reason",
            "difficulty": "medium",
            "text": (
                f"Assertion (A): {subtopics[0]} is essential for exam success in {ctx['chapter_title']}.\n"
                f"Reason (R): Board papers frequently test application of these ideas."
            ),
            "options": [
                "Both A and R are true and R is the correct explanation of A",
                "Both A and R are true but R is not the correct explanation of A",
                "A is true but R is false",
                "A is false but R is true",
            ],
            "correct_answer": "Both A and R are true and R is the correct explanation of A",
            "explanation": "Core subtopics are repeatedly assessed in CBSE-style papers.",
            "xp_reward": 15,
        },
        {
            "question_type": "hots",
            "difficulty": "hard",
            "text": f"Design a 5-mark answer plan for a question combining two ideas from «{ctx['chapter_title']}».",
            "options": [],
            "correct_answer": "Introduction, two linked concepts with examples, conclusion",
            "explanation": "Structured answers earn partial marks even if one detail is imperfect.",
            "xp_reward": 20,
        },
        {
            "question_type": "numerical",
            "difficulty": "medium",
            "text": f"Pick one formula from «{ctx['chapter_title']}» and solve a numerical using realistic values (show units).",
            "options": [],
            "correct_answer": "Student solution with correct units and justified steps",
            "explanation": "Numericals must include given data, formula, substitution, and unit.",
            "xp_reward": 18,
        },
    ]

    minimum = max(3, minimum)
    return {
        "content_blocks": blocks[: max(minimum, len(blocks))],
        "resources": resources[: max(minimum, len(resources))],
        "important_questions": questions[: max(minimum, len(questions))],
    }