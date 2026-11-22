"""
Seed script to populate initial curriculum, content, questions, badges, and demo data.
"""

from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

from accounts.models import StudentProfile
from curriculum.models import ClassLevel, Board, ClassBoard, Subject, SubjectSubsection, Chapter
from content.models import ContentBlock, Resource, SavedNote, UserProgress
from quiz.models import Question, DailyChallenge
from rewards.models import Badge
from exams.models import MockTest, SamplePaper

User = get_user_model()


class Command(BaseCommand):
    help = "Seed database with comprehensive educational curriculum and demo data"

    def handle(self, *args, **options):
        self.stdout.write("Starting database seeding...")

        # 1. Create Superuser & Demo Student
        admin_user, _ = User.objects.get_or_create(
            email="admin@eduspark.com",
            defaults={
                "full_name": "EduSpark Admin",
                "role": "admin",
                "is_staff": True,
                "is_superuser": True,
                "is_email_verified": True,
            },
        )
        admin_user.set_password("admin123")
        admin_user.save()

        student_user, _ = User.objects.get_or_create(
            email="student@eduspark.com",
            defaults={
                "full_name": "Aarav Sharma",
                "role": "student",
                "is_email_verified": True,
            },
        )
        student_user.set_password("student123")
        student_user.save()

        # 2. Create Classes 1 to 10
        class_palette = [
            ("#3B82F6", "rgba(59,130,246,0.1)", "🎒"),
            ("#10B981", "rgba(16,185,129,0.1)", "✏️"),
            ("#F59E0B", "rgba(245,158,11,0.1)", "🎨"),
            ("#8B5CF6", "rgba(139,92,246,0.1)", "📐"),
            ("#EC4899", "rgba(236,72,153,0.1)", "🔬"),
            ("#06B6D4", "rgba(6,182,212,0.1)", "🌍"),
            ("#14B8A6", "rgba(20,184,166,0.1)", "💡"),
            ("#F97316", "rgba(249,115,22,0.1)", "🚀"),
            ("#6366F1", "rgba(99,102,241,0.1)", "🔭"),
            ("#4F46E5", "rgba(79,70,229,0.1)", "🎓"),
        ]

        class_levels = {}
        for num in range(1, 11):
            color, bg_color, emoji = class_palette[num - 1]
            cl, _ = ClassLevel.objects.update_or_create(
                number=num,
                defaults={
                    "name": f"Class {num}",
                    "emoji": emoji,
                    "color": color,
                    "bg_color": bg_color,
                    "is_active": True,
                },
            )
            class_levels[num] = cl

        self.stdout.write(f"[OK] Created {len(class_levels)} classes")

        # 3. Create Boards
        boards_data = [
            ("CBSE", "Central Board of Secondary Education", "National standard curriculum with NCERT alignment", "🇮🇳", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "12.5M"),
            ("ICSE", "Indian Certificate of Secondary Education", "Comprehensive, application-focused curriculum", "🏛️", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "2.8M"),
            ("IGCSE", "International General Certificate of Secondary Education", "Cambridge global curriculum framework", "🌐", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "850K"),
            ("CISCE", "Council for the Indian School Certificate Examinations", "In-depth class 10 council certification", "📜", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "3.1M"),
            ("IB", "International Baccalaureate", "Inquiry-based international diploma program", "🌟", "#EC4899", "linear-gradient(135deg, #EC4899, #BE185D)", "450K"),
        ]

        boards = {}
        for code, full_name, desc, emoji, col, grad, count in boards_data:
            b, _ = Board.objects.update_or_create(
                name=code,
                defaults={
                    "full_name": full_name,
                    "description": desc,
                    "emoji": emoji,
                    "color": col,
                    "gradient": grad,
                    "student_count": count,
                    "is_active": True,
                },
            )
            boards[code] = b

        self.stdout.write(f"[OK] Created {len(boards)} boards")

        # 4. Map Class-Boards:
        # Classes 1-9: CBSE, ICSE, IGCSE
        # Class 10: CBSE, CISCE, IB
        class_boards = []
        for num in range(1, 10):
            cl = class_levels[num]
            for b_code in ["CBSE", "ICSE", "IGCSE"]:
                cb, _ = ClassBoard.objects.get_or_create(
                    class_level=cl, board=boards[b_code], defaults={"is_active": True}
                )
                class_boards.append(cb)

        # Class 10
        cl10 = class_levels[10]
        for b_code in ["CBSE", "CISCE", "IB"]:
            cb, _ = ClassBoard.objects.get_or_create(
                class_level=cl10, board=boards[b_code], defaults={"is_active": True}
            )
            class_boards.append(cb)

        self.stdout.write(f"[OK] Created {len(class_boards)} class-board configurations")

        # Set default profile for student
        student_profile, _ = StudentProfile.objects.get_or_create(
            user=student_user,
            defaults={
                "class_level": class_levels[10],
                "board": boards["CBSE"],
                "xp_points": 1450,
                "coins": 320,
                "level": 2,
                "daily_streak": 5,
                "longest_streak": 12,
                "total_study_time_minutes": 480,
                "total_questions_solved": 86,
                "total_chapters_completed": 4,
            },
        )

        # 5. Create Subjects for key ClassBoards (especially Class 10 CBSE as showcase, plus Class 9 CBSE)
        subjects_spec = [
            ("Science", "science", "🔬", "#06B6D4", "linear-gradient(135deg, #06B6D4, #0891B2)", "Physics, Chemistry, and Biology fundamentals", 16),
            ("Mathematics", "maths", "📐", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "Algebra, Geometry, Trigonometry, and Statistics", 15),
            ("Hindi", "hindi", "🇮🇳", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "Vyakaran, Kshitij, Kritika, and creative writing", 12),
            ("English", "english", "📖", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "First Flight, Footprints without Feet, and Grammar", 14),
            ("History", "history", "🏛️", "#EC4899", "linear-gradient(135deg, #EC4899, #BE185D)", "India and the Contemporary World, Timelines", 8),
            ("Geography", "geography", "🌍", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "Contemporary India, Resources, Agriculture, Maps", 7),
            ("Spanish", "spanish", "🇪🇸", "#F97316", "linear-gradient(135deg, #F97316, #C2410C)", "Spanish vocabulary, conjugations, and conversation", 10),
            ("French", "french", "🇫🇷", "#6366F1", "linear-gradient(135deg, #6366F1, #4338CA)", "Entre Jeunes, French grammar, and comprehension", 10),
            ("Sanskrit", "sanskrit", "🪷", "#EAB308", "linear-gradient(135deg, #EAB308, #A16207)", "Shemushi, Vyakaranavithi, Subhashitani", 8),
            ("German", "german", "🇩🇪", "#14B8A6", "linear-gradient(135deg, #14B8A6, #0F766E)", "Wir Grundstufe, German vocabulary and dialog", 10),
        ]

        target_cbs = [
            ClassBoard.objects.get(class_level=class_levels[10], board=boards["CBSE"]),
            ClassBoard.objects.get(class_level=class_levels[9], board=boards["CBSE"]),
            ClassBoard.objects.get(class_level=class_levels[10], board=boards["CISCE"]),
        ]

        created_subjects = {}
        for cb in target_cbs:
            for idx, (s_name, s_type, s_icon, s_col, s_grad, s_desc, s_chap) in enumerate(subjects_spec):
                subj, _ = Subject.objects.update_or_create(
                    class_board=cb,
                    name=s_name,
                    defaults={
                        "subject_type": s_type,
                        "icon": s_icon,
                        "color": s_col,
                        "gradient": s_grad,
                        "description": s_desc,
                        "total_chapters": s_chap,
                        "order": idx,
                        "is_active": True,
                    },
                )
                created_subjects[(cb.id, s_type)] = subj

        self.stdout.write("[OK] Created subjects across Class 10 & 9 CBSE/CISCE")

        # 6. For Class 10 CBSE Science: Create Subsections (Physics, Chemistry, Biology)
        cb10_cbse = ClassBoard.objects.get(class_level=class_levels[10], board=boards["CBSE"])
        science_10 = created_subjects[(cb10_cbse.id, "science")]

        physics_sub, _ = SubjectSubsection.objects.get_or_create(
            subject=science_10,
            name="Physics",
            defaults={"icon": "⚡", "description": "Light, Electricity, and Magnetic Effects", "order": 1},
        )
        chemistry_sub, _ = SubjectSubsection.objects.get_or_create(
            subject=science_10,
            name="Chemistry",
            defaults={"icon": "🧪", "description": "Chemical Reactions, Acids, Bases, Carbon", "order": 2},
        )
        biology_sub, _ = SubjectSubsection.objects.get_or_create(
            subject=science_10,
            name="Biology",
            defaults={"icon": "🧬", "description": "Life Processes, Control & Coordination, Heredity", "order": 3},
        )

        # 7. Create Chapters under Science Subsections
        chapters_data = [
            # Physics
            (
                physics_sub,
                "Light – Reflection and Refraction",
                "Explore spherical mirrors, lenses, laws of reflection, and refraction.",
                1,
                "medium",
                45,
            ),
            (
                physics_sub,
                "Electricity",
                "Ohm's Law, resistance, series and parallel circuits, and heating effects.",
                2,
                "hard",
                50,
            ),
            (
                physics_sub,
                "Magnetic Effects of Electric Current",
                "Magnetic field lines, solenoid, Fleming's left hand rule, and electromagnetic induction.",
                3,
                "medium",
                40,
            ),
            # Chemistry
            (
                chemistry_sub,
                "Chemical Reactions and Equations",
                "Balancing reactions, combination, decomposition, displacement, and redox.",
                1,
                "easy",
                35,
            ),
            (
                chemistry_sub,
                "Acids, Bases and Salts",
                "pH scale, indicators, neutralization, and common salts in daily life.",
                2,
                "medium",
                40,
            ),
            (
                chemistry_sub,
                "Carbon and its Compounds",
                "Covalent bonding, homologous series, functional groups, and ethanol.",
                3,
                "hard",
                55,
            ),
            # Biology
            (
                biology_sub,
                "Life Processes",
                "Nutrition, cellular respiration, transportation, and excretion in plants and animals.",
                1,
                "hard",
                60,
            ),
            (
                biology_sub,
                "Control and Coordination",
                "Human nervous system, reflex actions, plant tropisms, and hormones.",
                2,
                "medium",
                45,
            ),
        ]

        created_chapters = []
        for sub, title, desc, chap_num, diff, time_est in chapters_data:
            chap, _ = Chapter.objects.update_or_create(
                subject=science_10,
                title=title,
                defaults={
                    "subsection": sub,
                    "description": desc,
                    "chapter_number": chap_num,
                    "difficulty": diff,
                    "estimated_time_minutes": time_est,
                    "order": chap_num,
                    "is_active": True,
                },
            )
            created_chapters.append(chap)

        self.stdout.write(f"[OK] Created {len(created_chapters)} showcase Science chapters")

        # 8. Add Content Blocks, Resources, and Notes for Light – Reflection and Refraction
        light_chap = created_chapters[0]  # Light

        content_blocks = [
            ("explanation", "Reflection of Light & Spherical Mirrors", "When light rays fall on a polished reflective surface, they bounce back into the same medium. A spherical mirror is a reflective surface that forms part of an imaginary hollow sphere of glass.\n\n- **Concave Mirror**: Curves inward. Converges parallel rays to a real focus.\n- **Convex Mirror**: Curves outward. Diverges parallel rays; virtual focus.", 1),
            ("formula", "Mirror Formula and Magnification", "The relation connecting object distance ($u$), image distance ($v$), and focal length ($f$):\n\n$$\\frac{1}{f} = \\frac{1}{v} + \\frac{1}{u}$$\n\nMagnification produced by a spherical mirror:\n\n$$m = \\frac{h'}{h} = -\\frac{v}{u}$$\n\n*Sign convention reminder*: Distances measured in the direction of incident light are positive; opposite are negative.", 2),
            ("definition", "Refractive Index ($n$)", "Refractive index of a medium is defined as the ratio of the speed of light in vacuum ($c$) to the speed of light in the medium ($v$):\n\n$$n = \\frac{c}{v}$$\n\nSnell's Law of Refraction: $\\frac{\\sin i}{\\sin r} = \\text{constant} = \\frac{n_2}{n_1}$", 3),
            ("diagram", "Ray Diagram for Concave Mirror (Object between C and F)", "When the object is placed between Center of Curvature (C) and Focus (F), the real, inverted, and magnified image is formed beyond C.\n\nRay 1: Parallel to principal axis passes through F after reflection.\nRay 2: Passing through F reflects parallel to principal axis.", 4),
            ("example", "Real-Life Application: Rear-View Mirrors", "Convex mirrors are universally used as rear-view mirrors in automobiles because:\n1. They always produce an erect (though diminished) image.\n2. They possess a much wider field of view compared to plane mirrors as they curve outwards.", 5),
            ("summary", "Quick Chapter Recap", "• Focal length $f = R/2$ for spherical mirrors.\n• Concave mirrors form both real and virtual images depending on object position.\n• Convex lens is converging; concave lens is diverging.\n• Lens formula: $\\frac{1}{f} = \\frac{1}{v} - \\frac{1}{u}$.\n• Power of lens $P = \\frac{1}{f\\text{ (in meters)}}$ measured in Dioptres ($D$).", 6),
        ]

        for c_type, c_title, c_body, c_order in content_blocks:
            ContentBlock.objects.update_or_create(
                chapter=light_chap,
                title=c_title,
                defaults={"content_type": c_type, "body": c_body, "order": c_order},
            )

        # Resources for Light
        resources_data = [
            ("pdf", "NCERT Chapter 10 Light Complete PDF Notes", "Handcrafted chapter notes with solved NCERT examples and formulas.", "https://ncert.nic.in/textbook/pdf/jesc110.pdf", "📄", 1),
            ("animation", "Interactive 3D Optics & Ray Diagram Simulator", "Simulate ray trajectories across concave/convex mirrors and thin lenses.", "https://phet.colorado.edu/en/simulations/geometric-optics", "✨", 2),
            ("worksheet", "Class 10 Optics Practice Worksheet (30 Questions)", "High-yield numericals on mirror and lens formula with detailed hints.", "https://example.com/worksheets/light-class10.pdf", "📝", 3),
            ("book", "NCERT Class 10 Science Official Textbook", "Official digital edition with highlighted definitions and board exam callouts.", "https://ncert.nic.in/textbook.php?jesc1=10-16", "📚", 4),
            ("website", "Khan Academy: Physics - Geometric Optics", "In-depth interactive video modules explaining Snell's Law and total internal reflection.", "https://www.khanacademy.org/science/in-in-class10th-physics", "🌐", 5),
        ]

        for r_type, r_title, r_desc, r_url, r_icon, r_order in resources_data:
            Resource.objects.update_or_create(
                chapter=light_chap,
                title=r_title,
                defaults={"resource_type": r_type, "description": r_desc, "url": r_url, "icon": r_icon, "order": r_order},
            )

        # Saved notes for demo user
        SavedNote.objects.get_or_create(
            user=student_user,
            chapter=light_chap,
            title="Key formulas for Light (Mirror & Lens)",
            defaults={
                "content": "Mirror: 1/f = 1/v + 1/u, m = -v/u\nLens: 1/f = 1/v - 1/u, m = v/u\nPower: P = 1/f (in meters), convex lens has positive power (+D), concave has negative (-D).",
                "is_ai_generated": False,
            },
        )

        UserProgress.objects.get_or_create(
            user=student_user,
            chapter=light_chap,
            defaults={"is_completed": True, "progress_percentage": 100, "time_spent_minutes": 85},
        )

        self.stdout.write("[OK] Seeded ContentBlocks, Resources, and Notes for Light")

        # 9. Create Questions for Light & Chemical Reactions
        chem_chap = created_chapters[3]  # Chemical Reactions

        questions_data = [
            # MCQ
            (
                light_chap,
                "mcq",
                "easy",
                "An object is placed at a distance of 0.25 m in front of a plane mirror. The distance between the object and image will be:",
                ["0.25 m", "1.0 m", "0.5 m", "0.125 m"],
                "0.5 m",
                "In a plane mirror, object distance equals image distance (0.25 m behind). Hence total distance between object and image = 0.25 + 0.25 = 0.5 m.",
                True,
            ),
            (
                light_chap,
                "mcq",
                "medium",
                "A concave mirror produces three times magnified real image of an object placed at 10 cm in front of it. Where is the image located?",
                ["-30 cm", "+30 cm", "-20 cm", "+20 cm"],
                "-30 cm",
                "Given m = -3 (real image), u = -10 cm. Since m = -v/u, -3 = -v/(-10) => v = -30 cm in front of the mirror.",
                True,
            ),
            (
                light_chap,
                "assertion_reason",
                "hard",
                "Assertion (A): The center of curvature of a concave mirror lies in front of it.\nReason (R): The reflecting surface of a concave mirror is curved inwards.",
                [
                    "Both A and R are true and R is the correct explanation of A",
                    "Both A and R are true but R is not the correct explanation of A",
                    "A is true but R is false",
                    "A is false but R is true",
                ],
                "Both A and R are true and R is the correct explanation of A",
                "Because the concave mirror curves inwards towards the sphere's center, its center of curvature lies in front of the reflective surface.",
                True,
            ),
            (
                light_chap,
                "numerical",
                "hard",
                "A convex lens has a focal length of 20 cm. At what distance should an object be placed from the lens so that it forms a real image at 40 cm on the other side? (Enter distance magnitude in cm, e.g. 40)",
                [],
                "40",
                "Using lens formula 1/f = 1/v - 1/u: 1/20 = 1/40 - 1/u => 1/u = 1/40 - 1/20 = -1/40 => u = -40 cm.",
                True,
            ),
            (
                light_chap,
                "fill_blank",
                "easy",
                "The SI unit of power of a lens is __________.",
                [],
                "dioptre",
                "The power of a lens is expressed in Dioptres (D), defined as 1 m^-1.",
                False,
            ),
            (
                light_chap,
                "hots",
                "hard",
                "Why do stars twinkle while planets do not twinkle when viewed from the Earth's surface?",
                [
                    "Stars are point-sized sources of light subject to atmospheric refraction fluctuations",
                    "Planets emit their own varying light intensity",
                    "Planets have thicker atmospheres than stars",
                    "Earth's magnetic field shields light from planets",
                ],
                "Stars are point-sized sources of light subject to atmospheric refraction fluctuations",
                "Stars are extremely distant, acting as point sources. Planets are closer and act as extended sources, averaging out refraction flickers.",
                True,
            ),
            # Chemistry Questions
            (
                chem_chap,
                "mcq",
                "easy",
                "Which of the following is a decomposition reaction?",
                [
                    "2H2 + O2 -> 2H2O",
                    "CaCO3 -> CaO + CO2",
                    "Zn + H2SO4 -> ZnSO4 + H2",
                    "NaOH + HCl -> NaCl + H2O",
                ],
                "CaCO3 -> CaO + CO2",
                "Thermal decomposition of calcium carbonate yields calcium oxide and carbon dioxide gas.",
                True,
            ),
            (
                chem_chap,
                "mcq",
                "medium",
                "When iron nails are immersed in copper sulphate solution, the blue color changes to:",
                ["Colorless", "Light Green", "Brown", "Yellow"],
                "Light Green",
                "Iron displaces copper from copper sulphate forming ferrous sulphate (FeSO4), which gives a characteristic light green color.",
                True,
            ),
        ]

        created_questions = []
        for chap, q_type, diff, text, opts, ans, expl, is_imp in questions_data:
            q, _ = Question.objects.update_or_create(
                text=text,
                defaults={
                    "subject": chap.subject,
                    "chapter": chap,
                    "question_type": q_type,
                    "difficulty": diff,
                    "options": opts,
                    "correct_answer": ans,
                    "explanation": expl,
                    "is_important": is_imp,
                    "xp_reward": 15 if diff == "hard" else 10,
                },
            )
            created_questions.append(q)

        self.stdout.write(f"[OK] Created {len(created_questions)} curriculum questions")

        # 10. Create Daily Challenge
        today = timezone.now().date()
        daily_ch, _ = DailyChallenge.objects.update_or_create(
            date=today,
            defaults={
                "title": "Daily Spark Challenge: Optics & Chemical Reactions",
                "description": "5 high-yield questions to maintain your streak and earn +200 bonus XP!",
                "xp_bonus": 200,
                "time_limit_seconds": 300,
                "is_active": True,
            },
        )
        daily_ch.questions.set(created_questions[:5])

        # 11. Create Achievement Badges
        badges_data = [
            ("Quick Learner", "⚡", "Completed your first study module", "Complete any 1 chapter", 50, "study", "#3B82F6"),
            ("Streak Master", "🔥", "Maintained a 7-day study streak", "Keep a daily streak for 7 consecutive days", 150, "streak", "#F59E0B"),
            ("Optics Wizard", "🔬", "Scored 100% on the Physics Light quiz", "Score perfect 100% on any Science quiz", 200, "quiz", "#8B5CF6"),
            ("Exam Champion", "🏆", "Completed a full-length Board Mock Test", "Finish any Class 10 mock test with >= 80% marks", 300, "special", "#10B981"),
            ("Curiosity Spark", "🤖", "Asked 10 insightful questions to AI Study Assistant", "Interact with AI Tutor 10 times", 100, "study", "#EC4899"),
        ]

        for b_name, b_icon, b_desc, b_crit, b_xp, b_type, b_col in badges_data:
            Badge.objects.update_or_create(
                name=b_name,
                defaults={
                    "icon": b_icon,
                    "description": b_desc,
                    "criteria": b_crit,
                    "xp_required": b_xp,
                    "badge_type": b_type,
                    "color": b_col,
                    "is_active": True,
                },
            )

        self.stdout.write("[OK] Created achievement badges")

        # 12. Create Mock Tests & Sample Papers
        mock_test, _ = MockTest.objects.update_or_create(
            title="Class 10 CBSE Science Board Mock Test 2025",
            defaults={
                "description": "Full syllabus mock examination structured strictly according to the latest CBSE pattern.",
                "class_level": class_levels[10],
                "board": boards["CBSE"],
                "subject": science_10,
                "duration_minutes": 60,
                "total_marks": 50,
                "passing_marks": 17,
                "instructions": "1. All questions are compulsory.\n2. Negative marking does not apply.\n3. Keep scrap paper handy for numericals.",
                "is_active": True,
            },
        )
        mock_test.questions.set(created_questions)

        sample_papers_data = [
            ("CBSE Class 10 Science Official Sample Paper 2024-25", class_levels[10], boards["CBSE"], science_10, 2025, "sample", "https://cbseacademic.nic.in/sqp_classx_2024-25.html", "https://cbseacademic.nic.in/ms_classx_2024-25.html", "1.8 MB", "CBSE released official SQP with marking scheme solutions."),
            ("CBSE Class 10 Science Previous Year Board Paper 2024", class_levels[10], boards["CBSE"], science_10, 2024, "pyq", "https://cbse.gov.in/cbsenew/question-paper.html", "https://cbse.gov.in/cbsenew/marking-scheme.html", "2.1 MB", "Actual CBSE 2024 board question paper Set 1/2/3."),
            ("ICSE Class 9 Science Specimen Question Paper 2024", class_levels[9], boards["CBSE"], created_subjects[(target_cbs[1].id, "science")], 2024, "sample", "https://cisce.org/specimen-question-papers-class-x/", "", "1.5 MB", "Council specimen question paper with blueprint."),
        ]

        for p_title, p_cl, p_bd, p_subj, p_yr, p_type, p_pdf, p_sol, p_sz, p_desc in sample_papers_data:
            SamplePaper.objects.update_or_create(
                title=p_title,
                defaults={
                    "class_level": p_cl,
                    "board": p_bd,
                    "subject": p_subj,
                    "year": p_yr,
                    "paper_type": p_type,
                    "pdf_url": p_pdf,
                    "solution_url": p_sol,
                    "file_size": p_sz,
                    "description": p_desc,
                },
            )

        self.stdout.write("[OK] Created mock tests & sample papers")
        self.stdout.write(self.style.SUCCESS("EduSpark database seeded successfully!"))
