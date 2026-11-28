"""
Class-wise subject catalog (Classes I–XII) aligned with typical Indian school progression.
Physics/Chemistry/Biology are senior-only; EVS and combined Science for primary/middle.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

STREAM_NONE = frozenset()

# (name, subject_type, icon, color, gradient, description, chapter_count, streams)
@dataclass(frozen=True)
class SubjectTemplate:
    name: str
    subject_type: str
    icon: str
    color: str
    gradient: str
    description: str
    chapter_count: int
    streams: frozenset[str] = STREAM_NONE  # empty = all streams / all lower classes


def _tpl(
    name: str,
    subject_type: str,
    icon: str,
    color: str,
    gradient: str,
    description: str,
    chapters: int,
    streams: Iterable[str] | None = None,
) -> SubjectTemplate:
    return SubjectTemplate(
        name=name,
        subject_type=subject_type,
        icon=icon,
        color=color,
        gradient=gradient,
        description=description,
        chapter_count=chapters,
        streams=frozenset(streams or ()),
    )


# —— Primary (I–II) ——
_PRIMARY = [
    _tpl("Environmental Studies", "evs", "🌱", "#22C55E", "linear-gradient(135deg, #22C55E, #16A34A)", "Nature, food, water, and our surroundings", 12),
    _tpl("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "Reading, phonics, and stories", 10),
    _tpl("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Hindi varnmala and simple comprehension", 10),
    _tpl("Mathematics", "maths", "🔢", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Numbers, shapes, and patterns", 12),
]

# —— Upper primary (III–V) ——
_UPPER_PRIMARY = [
    _tpl("Environmental Studies", "evs", "🌱", "#22C55E", "linear-gradient(135deg, #22C55E, #16A34A)", "EVS themes: plants, animals, family, and maps", 14),
    _tpl("Mathematics", "maths", "🔢", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Arithmetic, geometry, and data", 14),
    _tpl("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "Grammar, literature, and writing", 12),
    _tpl("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Vyakaran, reading, and composition", 12),
    _tpl("Computer Science", "computer_science", "💻", "#06B6D4", "linear-gradient(135deg, #06B6D4, #0891B2)", "Computer basics and digital literacy", 8),
]

# —— Middle (VI–VIII) ——
_MIDDLE = [
    _tpl("Science", "science", "🔬", "#06B6D4", "linear-gradient(135deg, #06B6D4, #0891B2)", "Physics, chemistry, and biology fundamentals (integrated)", 16),
    _tpl("Social Science", "social_science", "🌏", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "History, civics, and geography (combined)", 14),
    _tpl("Mathematics", "maths", "📐", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Algebra, geometry, and mensuration", 15),
    _tpl("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "Literature and language skills", 12),
    _tpl("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Vyakaran and comprehension", 12),
    _tpl("Sanskrit", "sanskrit", "🪷", "#EAB308", "linear-gradient(135deg, #EAB308, #A16207)", "Sanskrit introduction and vyakaran", 8),
]

# —— Secondary (IX–X) ——
_SECONDARY = [
    _tpl("Science", "science", "🔬", "#06B6D4", "linear-gradient(135deg, #06B6D4, #0891B2)", "Integrated science for board preparation", 16),
    _tpl("Mathematics", "maths", "📐", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Algebra, geometry, trigonometry, and statistics", 15),
    _tpl("Social Science", "social_science", "🌏", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "History, geography, economics, and civics", 12),
    _tpl("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "First Flight and Footprints without Feet", 14),
    _tpl("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Kshitij, Kritika, and grammar", 12),
    _tpl("Sanskrit", "sanskrit", "🪷", "#EAB308", "linear-gradient(135deg, #EAB308, #A16207)", "Shemushi and vyakaran", 8),
    _tpl("Computer Science", "computer_science", "💻", "#14B8A6", "linear-gradient(135deg, #14B8A6, #0F766E)", "Programming and data basics", 10),
]

# —— Senior (XI–XII) — stream-tagged ——
_SENIOR = [
    _tpl("Physics", "physics", "⚡", "#6366F1", "linear-gradient(135deg, #6366F1, #4338CA)", "Mechanics, optics, electricity, and modern physics", 15, ("Science",)),
    _tpl("Chemistry", "chemistry", "🧪", "#EC4899", "linear-gradient(135deg, #EC4899, #BE185D)", "Physical, organic, and inorganic chemistry", 14, ("Science",)),
    _tpl("Biology", "biology", "🧬", "#22C55E", "linear-gradient(135deg, #22C55E, #16A34A)", "Botany, zoology, and human physiology", 14, ("Science",)),
    _tpl("Mathematics", "maths", "📐", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Calculus, algebra, and probability", 16, ("Science", "Commerce", "Vocational")),
    _tpl("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "Core English", 12, ("Science", "Commerce", "Humanities", "Vocational")),
    _tpl("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Core Hindi", 10, ("Science", "Commerce", "Humanities", "Vocational")),
    _tpl("Computer Science", "computer_science", "💻", "#06B6D4", "linear-gradient(135deg, #06B6D4, #0891B2)", "Programming and data structures", 12, ("Science",)),
    _tpl("Physical Education", "physical_education", "🏃", "#F97316", "linear-gradient(135deg, #F97316, #C2410C)", "Sports science and wellness", 6, ("Science", "Commerce", "Humanities", "Vocational")),
    _tpl("Accountancy", "accountancy", "📊", "#0EA5E9", "linear-gradient(135deg, #0EA5E9, #0284C7)", "Financial accounting", 14, ("Commerce",)),
    _tpl("Business Studies", "business_studies", "💼", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "Management and business environment", 12, ("Commerce",)),
    _tpl("Economics", "economics", "📈", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "Micro and macro economics", 12, ("Commerce", "Humanities", "Vocational")),
    _tpl("History", "history", "🏛️", "#EC4899", "linear-gradient(135deg, #EC4899, #BE185D)", "World and Indian history", 10, ("Humanities",)),
    _tpl("Geography", "geography", "🌍", "#14B8A6", "linear-gradient(135deg, #14B8A6, #0F766E)", "Physical and human geography", 10, ("Humanities",)),
    _tpl("Political Science", "political_science", "🏛", "#DC2626", "linear-gradient(135deg, #DC2626, #B91C1C)", "Constitution and political theory", 10, ("Humanities",)),
    _tpl("Psychology", "psychology", "🧠", "#A855F7", "linear-gradient(135deg, #A855F7, #7E22CE)", "Human behaviour and cognition", 8, ("Humanities",)),
    _tpl("Sociology", "sociology", "👥", "#64748B", "linear-gradient(135deg, #64748B, #475569)", "Society, culture, and change", 8, ("Humanities",)),
    _tpl("Vocational Studies", "business_studies", "🛠️", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Applied vocational skills", 10, ("Vocational",)),
]


def templates_for_class(class_number: int) -> list[SubjectTemplate]:
    if class_number <= 2:
        return list(_PRIMARY)
    if class_number <= 5:
        return list(_UPPER_PRIMARY)
    if class_number <= 8:
        return list(_MIDDLE)
    if class_number <= 10:
        return list(_SECONDARY)
    if class_number >= 11:
        return list(_SENIOR)
    return []


def filter_for_stream(templates: list[SubjectTemplate], stream: str) -> list[SubjectTemplate]:
    if not stream:
        return templates
    stream = stream.strip()
    out = []
    for t in templates:
        if not t.streams:
            out.append(t)
        elif stream in t.streams:
            out.append(t)
    return out


BOARDS_BY_CLASS: dict[int, list[str]] = {}
for n in range(1, 13):
    if n <= 5:
        BOARDS_BY_CLASS[n] = ["CBSE", "ICSE", "IGCSE", "STATE"]
    elif n <= 9:
        BOARDS_BY_CLASS[n] = ["CBSE", "ICSE", "IGCSE", "IB", "STATE"]
    else:
        BOARDS_BY_CLASS[n] = ["CBSE", "ICSE", "IGCSE", "IB", "CISCE", "STATE"]