"""Distinct chapter / unit titles per subject for curriculum seeding."""

from __future__ import annotations

from .catalog import SubjectTemplate

OUTLINES_BY_NAME: dict[str, list[str]] = {
    "Physics": [
        "Physical World and Measurement",
        "Kinematics",
        "Laws of Motion",
        "Work, Energy and Power",
        "Motion of System of Particles and Rigid Body",
        "Gravitation",
        "Properties of Bulk Matter",
        "Thermodynamics",
        "Behaviour of Perfect Gases and Kinetic Theory",
        "Oscillations and Waves",
        "Electrostatics",
        "Current Electricity",
        "Magnetic Effects of Current and Magnetism",
        "Electromagnetic Induction and Alternating Currents",
        "Electromagnetic Waves",
    ],
    "Chemistry": [
        "Some Basic Concepts of Chemistry",
        "Structure of Atom",
        "Classification of Elements and Periodicity in Properties",
        "Chemical Bonding and Molecular Structure",
        "States of Matter",
        "Thermodynamics",
        "Equilibrium",
        "Redox Reactions",
        "Hydrogen",
        "The s-Block Elements",
        "The p-Block Elements",
        "Organic Chemistry — Some Basic Principles and Techniques",
        "Hydrocarbons",
        "Environmental Chemistry",
    ],
    "Biology": [
        "The Living World",
        "Biological Classification",
        "Plant Kingdom",
        "Animal Kingdom",
        "Morphology of Flowering Plants",
        "Anatomy of Flowering Plants",
        "Structural Organisation in Animals",
        "Cell: The Unit of Life",
        "Biomolecules",
        "Cell Cycle and Cell Division",
        "Photosynthesis in Higher Plants",
        "Respiration in Plants",
        "Plant Growth and Development",
        "Digestion and Absorption",
    ],
    "Mathematics": [
        "Sets",
        "Relations and Functions",
        "Trigonometric Functions",
        "Principle of Mathematical Induction",
        "Complex Numbers and Quadratic Equations",
        "Linear Inequalities",
        "Permutations and Combinations",
        "Binomial Theorem",
        "Sequences and Series",
        "Straight Lines",
        "Conic Sections",
        "Introduction to Three Dimensional Geometry",
        "Limits and Derivatives",
        "Mathematical Reasoning",
        "Statistics",
        "Probability",
    ],
    "Science": [
        "Motion and Force",
        "Light and Reflection",
        "Electricity and Circuits",
        "Magnetic Effects of Electric Current",
        "Chemical Reactions and Equations",
        "Acids, Bases and Salts",
        "Metals and Non-metals",
        "Carbon and its Compounds",
        "Life Processes",
        "Control and Coordination",
        "Reproduction",
        "Heredity and Evolution",
        "Our Environment",
        "Natural Resources",
        "Sources of Energy",
        "Management of Natural Resources",
    ],
    "Social Science": [
        "India and the Contemporary World",
        "Nationalism in India",
        "Resources and Development",
        "Forest and Wildlife Resources",
        "Water Resources",
        "Agriculture",
        "Minerals and Energy Resources",
        "Manufacturing Industries",
        "Lifelines of National Economy",
        "Democracy and Diversity",
        "Gender, Religion and Caste",
        "Federalism",
    ],
    "English": [
        "Reading Comprehension",
        "Grammar and Tenses",
        "Writing Skills",
        "Literature — Short Stories",
        "Literature — Poetry",
        "Literature — Drama",
        "Formal Letter Writing",
        "Debate and Speech",
        "Notice and Article Writing",
        "Unseen Passages",
    ],
    "Hindi": [
        "व्याकरण — संज्ञा और सर्वनाम",
        "व्याकरण — क्रिया और विशेषण",
        "गद्यांश अध्ययन",
        "काव्यांश अध्ययन",
        "पत्र लेखन",
        "निबंध लेखन",
        "अनुच्छेद लेखन",
        "मुहावरे और लोकोक्तियाँ",
    ],
    "Environmental Studies": [
        "Family and Friends",
        "Food and Nutrition",
        "Water and Air",
        "Plants Around Us",
        "Animals Around Us",
        "Our Neighbourhood",
        "India — States and Symbols",
        "Festivals and Culture",
        "Safety and Health",
        "Maps and Directions",
    ],
    "Computer Science": [
        "Computer System Overview",
        "Encoding and Number Systems",
        "Programming Basics",
        "Control Structures",
        "Functions and Modules",
        "Data Types and Arrays",
        "File Handling",
        "Introduction to Databases",
        "Networking Fundamentals",
        "Cyber Safety and Ethics",
    ],
    "Accountancy": [
        "Introduction to Accounting",
        "Theory Base of Accounting",
        "Recording of Transactions",
        "Bank Reconciliation Statement",
        "Depreciation and Provisions",
        "Bill of Exchange",
        "Financial Statements",
        "Accounts from Incomplete Records",
        "Accounting for Partnership Firms",
        "Accounting for Companies",
    ],
    "Business Studies": [
        "Nature and Purpose of Business",
        "Forms of Business Organisation",
        "Public, Private and Global Enterprises",
        "Business Services",
        "Emerging Modes of Business",
        "Social Responsibilities of Business",
        "Management — Concept and Objectives",
        "Principles of Management",
        "Business Environment",
        "Planning and Organising",
    ],
    "Economics": [
        "Introduction to Microeconomics",
        "Consumer's Equilibrium and Demand",
        "Producer Behaviour and Supply",
        "Forms of Market and Price Determination",
        "Introduction to Macroeconomics",
        "National Income Accounting",
        "Money and Banking",
        "Income Determination",
        "Government Budget and the Economy",
        "Balance of Payments",
    ],
    "History": [
        "Writing and City Life",
        "An Empire Across Three Continents",
        "Nomadic Empires",
        "The Three Orders",
        "Changing Cultural Traditions",
        "Paths to Modernisation",
        "Colonialism and the Countryside",
        "Rebels and the Raj",
    ],
    "Geography": [
        "Human Geography",
        "The World Population",
        "Human Development",
        "Primary Activities",
        "Secondary Activities",
        "Tertiary and Quaternary Activities",
        "Transport and Communication",
        "International Trade",
        "India — Location and Physiography",
        "India — Climate and Vegetation",
    ],
    "Political Science": [
        "Political Theory — An Introduction",
        "Freedom",
        "Equality",
        "Social Justice",
        "Rights",
        "Citizenship",
        "Nationalism",
        "Secularism",
        "Constitution as a Living Document",
        "Federalism in India",
    ],
    "Psychology": [
        "What is Psychology?",
        "Methods of Enquiry",
        "Human Development",
        "Sensory and Perceptual Processes",
        "Learning",
        "Human Memory",
        "Thinking and Reasoning",
        "Motivation and Emotion",
    ],
    "Sanskrit": [
        "वर्णमाला और मात्राएँ",
        "सन्धि",
        "समास",
        "कारक और विभक्ति",
        "धातुरूप",
        "शब्दरूप",
        "अनुवाद अभ्यास",
        "श्लोक अध्ययन",
    ],
}

OUTLINES_BY_TYPE: dict[str, list[str]] = {
    "evs": OUTLINES_BY_NAME["Environmental Studies"],
    "social_science": OUTLINES_BY_NAME["Social Science"],
    "physical_education": [
        "Physical Fitness and Wellness",
        "Olympic Movement",
        "Yoga and Asanas",
        "Training in Sports",
        "Sports Nutrition",
        "Psychology in Sports",
    ],
    "sociology": [
        "Sociology and Society",
        "Terms and Concepts",
        "Social Institutions",
        "Culture and Socialisation",
        "Social Change",
    ],
}


def chapter_titles_for(
    subject: SubjectTemplate, count: int, *, class_number: int = 0
) -> list[str]:
    """Return fallback chapter titles.

    When *class_number* is provided the static list is only used if it
    looks appropriate for that grade; otherwise generic numbered titles
    are returned so that Ollama can re-seed them later with correct data.
    """
    pool = OUTLINES_BY_NAME.get(subject.name)
    if not pool:
        pool = OUTLINES_BY_TYPE.get(subject.subject_type, [])

    if class_number and pool and subject.name == "Mathematics":
        _SENIOR_ONLY = {
            "sets", "relations and functions", "trigonometric functions",
            "principle of mathematical induction",
            "complex numbers and quadratic equations", "linear inequalities",
            "permutations and combinations", "binomial theorem",
            "sequences and series", "conic sections",
            "introduction to three dimensional geometry",
            "limits and derivatives",
        }
        if class_number <= 10 and any(
            t.strip().lower() in _SENIOR_ONLY for t in pool
        ):
            return [
                f"{subject.name} — Unit {i + 1}" for i in range(count)
            ]

    titles: list[str] = []
    for i in range(count):
        if i < len(pool):
            titles.append(pool[i])
        else:
            titles.append(f"{subject.name} — Unit {i + 1}")
    return titles