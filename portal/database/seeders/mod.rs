use laravel::db::{self, seeder};
use laravel::model::create;
use laravel::time::Timestamp;

use crate::models::{Article, Category, Tag, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let existing_roles = db::query!("SELECT id FROM roles LIMIT 1")
        .select_one()
        .await?;

    if existing_roles.is_some() {
        return Ok(());
    }

    let now = Timestamp::from(laravel::now());

    let permissions = [
        ("Create Articles", "articles.create", "Editorial"),
        ("Edit Own Articles", "articles.edit_own", "Editorial"),
        ("Edit Any Article", "articles.edit_any", "Editorial"),
        ("Submit for Review", "articles.submit", "Editorial"),
        ("Review & Request Changes", "articles.review", "Editorial"),
        ("Publish & Archive Articles", "articles.publish", "Editorial"),
        ("Delete Articles", "articles.delete", "Editorial"),
        ("Manage Categories & Tags", "categories.manage", "Taxonomy"),
        ("Curate Homepage Slots", "curation.manage", "Curation"),
        ("Manage Breaking News", "breaking.manage", "Curation"),
        ("Manage Newsroom Users", "users.manage", "Governance"),
        ("Manage Roles & Permissions", "roles.manage", "Governance"),
        ("View Audit Logs", "audit.view", "Governance"),
    ];

    let mut perm_ids = std::collections::HashMap::new();
    for (name, slug, group_name) in permissions {
        let row = db::query!(
            "INSERT INTO permissions (name, slug, group_name, created_at, updated_at)
             VALUES ({name}, {slug}, {group_name}, {now}, {now})
             RETURNING id"
        )
        .select_one()
        .await?
        .expect("inserted permission");
        let id: i64 = row.try_get("id")?;
        perm_ids.insert(slug, id);
    }

    let roles = [
        ("Super Admin", "super_admin", "Full system & governance access"),
        ("Chief Editor", "chief_editor", "Full editorial, curation, and publishing authority"),
        ("Sub-Editor", "sub_editor", "Desk review, editing, and publishing"),
        ("Reporter", "reporter", "Drafting and submitting stories for review"),
        ("Columnist", "columnist", "Submitting opinion and commentary pieces"),
        ("Reader", "reader", "Registered reader who can comment on stories"),
    ];

    let mut role_ids = std::collections::HashMap::new();
    for (name, slug, desc) in roles {
        let row = db::query!(
            "INSERT INTO roles (name, slug, description, created_at, updated_at)
             VALUES ({name}, {slug}, {desc}, {now}, {now})
             RETURNING id"
        )
        .select_one()
        .await?
        .expect("inserted role");
        let id: i64 = row.try_get("id")?;
        role_ids.insert(slug, id);
    }

    let role_perms: &[(&str, &[&str])] = &[
        (
            "super_admin",
            &[
                "articles.create",
                "articles.edit_own",
                "articles.edit_any",
                "articles.submit",
                "articles.review",
                "articles.publish",
                "articles.delete",
                "categories.manage",
                "curation.manage",
                "breaking.manage",
                "users.manage",
                "roles.manage",
                "audit.view",
            ],
        ),
        (
            "chief_editor",
            &[
                "articles.create",
                "articles.edit_own",
                "articles.edit_any",
                "articles.submit",
                "articles.review",
                "articles.publish",
                "articles.delete",
                "categories.manage",
                "curation.manage",
                "breaking.manage",
                "audit.view",
            ],
        ),
        (
            "sub_editor",
            &[
                "articles.create",
                "articles.edit_own",
                "articles.edit_any",
                "articles.submit",
                "articles.review",
                "articles.publish",
                "breaking.manage",
            ],
        ),
        ("reporter", &["articles.create", "articles.edit_own", "articles.submit"]),
        ("columnist", &["articles.create", "articles.edit_own", "articles.submit"]),
    ];

    for (role_slug, perms) in role_perms {
        let role_id = role_ids[role_slug];
        for perm_slug in *perms {
            let perm_id = perm_ids[perm_slug];
            db::query!(
                "INSERT INTO role_has_permissions (role_id, permission_id) VALUES ({role_id}, {perm_id}) ON CONFLICT DO NOTHING"
            )
            .statement()
            .await?;
        }
    }

    let admin = create!(User::factory() {
        name: "Matiur Rahman",
        email: "admin@prothomnews.test",
        designation: Some("Publisher & Super Admin".to_string()),
    })
    .await?;

    let editor = create!(User::factory() {
        name: "Sajjad Sharif",
        email: "editor@prothomnews.test",
        designation: Some("Chief Editor".to_string()),
    })
    .await?;

    let desk = create!(User::factory() {
        name: "Nusrat Jahan",
        email: "desk@prothomnews.test",
        designation: Some("Senior Sub-Editor".to_string()),
    })
    .await?;

    let reporter = create!(User::factory() {
        name: "Rafiqul Islam",
        email: "reporter@prothomnews.test",
        designation: Some("Special Correspondent".to_string()),
    })
    .await?;

    for (user_id, role_slug) in [
        (admin.id, "super_admin"),
        (editor.id, "chief_editor"),
        (desk.id, "sub_editor"),
        (reporter.id, "reporter"),
    ] {
        let uid = user_id as i64;
        let rid = role_ids[role_slug];
        db::query!("INSERT INTO user_has_roles (user_id, role_id) VALUES ({uid}, {rid})")
            .statement()
            .await?;
    }

    let categories_data = [
        ("Bangladesh", "বাংলাদেশ", "bangladesh", 1),
        ("Politics", "রাজনীতি", "politics", 2),
        ("World", "বিশ্ব", "world", 3),
        ("Business", "বাণিজ্য", "business", 4),
        ("Sports", "খেলা", "sports", 5),
        ("Entertainment", "বিনোদন", "entertainment", 6),
        ("Opinion", "মতামত", "opinion", 7),
        ("Technology", "প্রযুক্তি", "technology", 8),
        ("Lifestyle", "জীবনযাপন", "lifestyle", 9),
    ];

    let mut cat_ids = std::collections::HashMap::new();
    for (name, name_bn, slug, sort_order) in categories_data {
        let cat = create!(Category {
            name: name.to_string(),
            name_bn: name_bn.to_string(),
            slug: slug.to_string(),
            description: Some(format!("{name_bn} ({name}) সংবাদ ও বিশ্লেষণ")),
            sort_order,
        })
        .await?;
        cat_ids.insert(slug, cat.id);
    }

    for (name, slug) in [
        ("ঢাকা", "dhaka"),
        ("অর্থনীতি", "economy"),
        ("ক্রিকেট", "cricket"),
        ("প্রযুক্তি", "tech"),
        ("জলবায়ু", "climate"),
        ("বাজেট", "budget"),
    ] {
        create!(Tag {
            name: name.to_string(),
            slug: slug.to_string(),
        })
        .await?;
    }

    let articles_data = [
        (
            "মেট্রোরেল ও এলিভেটেড এক্সপ্রেসওয়ে সংযোগে রাজধানীর যানজট কমার নতুন আশা",
            Some("নতুন ইন্টারচেঞ্জ চালু হলে মতিঝিল থেকে উত্তরা যাত্রায় সময় কমবে অন্তত ২৫ মিনিট"),
            Some("বিশেষ প্রতিবেদন"),
            "metro-rail-elevated-expressway-dhaka-traffic",
            "রাজধানীর গণপরিবহন ব্যবস্থাকে আরও গতিশীল করতে মেট্রোরেল ও এলিভেটেড এক্সপ্রেসওয়ের মধ্যে সমন্বিত ইন্টারচেঞ্জ চালুর পরিকল্পনা চূড়ান্ত করা হয়েছে।",
            "ঢাকার ক্রমবর্ধমান যানজট নিরসনে মেট্রোরেল এবং ঢাকা এলিভেটেড এক্সপ্রেসওয়ের মধ্যে সরাসরি সংযোগ স্থাপনের উদ্যোগ নিয়েছে যোগাযোগ মন্ত্রণালয়।\n\nবিশেষজ্ঞরা বলছেন, ফার্মগেট ও কারওয়ান বাজার সংযোগস্থলে আধুনিক মাল্টি-মোডাল ট্রান্সপোর্ট হাব তৈরি হলে যাত্রীদের ভোগান্তি উল্লেখযোগ্যভাবে কমে আসবে।\n\nপ্রকল্প সংশ্লিষ্ট কর্মকর্তারা জানিয়েছেন, আগামী ছয় মাসের মধ্যেই প্রাথমিক নকশা ও দরপত্র প্রক্রিয়া সম্পন্ন হবে এবং দেশীয় প্রকৌশলীরা এতে নেতৃত্ব দেবেন।",
            "published",
            "bangladesh",
            Some("https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80"),
            true,
            true,
            14820_i64,
        ),
        (
            "রপ্তানি আয়ে নতুন গতি: তৈরি পোশাকের পাশাপাশি বাড়ছে তথ্যপ্রযুক্তি খাতের অবদান",
            Some("চলতি অর্থবছরের প্রথম প্রান্তিকে সফটওয়্যার ও ফ্রিল্যান্সিং খাতে প্রবৃদ্ধি ১৮ শতাংশ"),
            Some("অর্থনীতি"),
            "export-growth-rmg-and-it-sector",
            "বৈশ্বিক বাজারে নানা চ্যালেঞ্জ সত্ত্বেও দেশের রপ্তানি খাতে ইতিবাচক প্রবণতা দেখা দিয়েছে।",
            "তৈরি পোশাক খাতের পাশাপাশি সফটওয়্যার, ক্লাউড সার্ভিস এবং ডিজিটাল রপ্তানি আয় দ্রুত বাড়ছে বলে জানিয়েছে বাণিজ্য মন্ত্রণালয়।\n\nতরুণ উদ্যোক্তারা ইউরোপ ও উত্তর আমেরিকার বাজারে নতুন ক্লায়েন্ট যুক্ত করছেন, যা বৈদেশিক মুদ্রার রিজার্ভ শক্তিশালী করতে ভূমিকা রাখছে।",
            "published",
            "business",
            Some("https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80"),
            false,
            true,
            9430,
        ),
        (
            "টেস্ট সিরিজে টাইগারদের ঐতিহাসিক জয়, প্রশংসায় ভাসছে তরুণ পেস আক্রমণ",
            Some("শেষ দিনে দুর্দান্ত বোলিংয়ে প্রতিপক্ষকে গুটিয়ে দিয়ে সিরিজ নিশ্চিত করল বাংলাদেশ"),
            Some("ক্রিকেট"),
            "tigers-historic-test-series-victory",
            "মিরপুর শেরেবাংলা জাতীয় ক্রিকেট স্টেডিয়ামে রোমাঞ্চকর লড়াই শেষে জয় তুলে নিয়েছে স্বাগতিক বাংলাদেশ।",
            "দলের তরুণ পেসারদের নিয়ন্ত্রিত লাইন-লেন্থ ও শৃঙ্খলাবদ্ধ বোলিংয়ে চতুর্থ ইনিংসেই ভেঙে পড়ে প্রতিপক্ষের ব্যাটিং লাইনআপ।\n\nঅধিনায়ক ম্যাচ-পরবর্তী সংবাদ সম্মেলনে জানান, ঘরোয়া ক্রিকেটের ধারাবাহিক পরিচর্যাই এই সাফল্যের মূল ভিত্তি।",
            "published",
            "sports",
            Some("https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80"),
            true,
            true,
            18250,
        ),
        (
            "নবায়নযোগ্য জ্বালানি ও গ্রিন গ্রিড: দক্ষিণ এশিয়ায় আঞ্চলিক সহযোগিতার নতুন দিগন্ত",
            None,
            Some("বিশ্লেষণ"),
            "renewable-energy-south-asia-grid",
            "জলবিদ্যুৎ ও সৌরশক্তি বিনিময়ে আঞ্চলিক গ্রিড সংযোগ নিয়ে নতুন সমঝোতা স্মারক স্বাক্ষরের সম্ভাবনা তৈরি হয়েছে।",
            "পরিবেশবান্ধব জ্বালানি রূপান্তরে দক্ষিণ এশিয়ার দেশগুলো যৌথ বিনিয়োগের দিকে এগোচ্ছে।\n\nজ্বালানি অর্থনীতিবিদদের মতে, আন্তঃসীমান্ত গ্রিড চালু হলে গ্রীষ্মকালীন বিদ্যুৎ ঘাটতি মোকাবিলা সহজ হবে।",
            "published",
            "world",
            Some("https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            6110,
        ),
        (
            "সংসদীয় সংস্কার ও জবাবদিহিতা: নাগরিক প্রত্যাশা বনাম বাস্তবতা",
            None,
            Some("রাজনীতি"),
            "parliamentary-reform-accountability",
            "গণতান্ত্রিক প্রতিষ্ঠানগুলোকে আরও কার্যকর করতে স্থায়ী কমিটিগুলোর ক্ষমতা বাড়ানোর দাবি উঠেছে।",
            "রাজনৈতিক বিশ্লেষক ও নাগরিক সমাজের প্রতিনিধিরা মনে করেন, নীতি প্রণয়নে স্বচ্ছতা নিশ্চিত করতে সংসদীয় বিতর্কের মানোন্নয়ন জরুরি।\n\nআগামী অধিবেশনে কয়েকটি গুরুত্বপূর্ণ সংস্কার প্রস্তাব নিয়ে আলোচনা হওয়ার কথা রয়েছে।",
            "published",
            "politics",
            Some("https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            7840,
        ),
        (
            "সিস্টেমস প্রোগ্রামিং ও রাস্ট: আধুনিক ওয়েব অবকাঠামোয় নতুন বিপ্লব",
            Some("মেমোরি সেফটি ও উচ্চ পারফরম্যান্সের কারণে বড় নিউজ পোর্টালগুলোও ঝুঁকছে রাস্ট-ভিত্তিক ব্যাকএন্ডে"),
            Some("প্রযুক্তি"),
            "rust-modern-web-infrastructure",
            "উচ্চ ট্রাফিকের ওয়েব প্ল্যাটফর্মগুলোতে ল্যাটেন্সি কমাতে এবং নিরাপত্তা বাড়াতে রাস্ট এখন প্রথম সারির পছন্দ।",
            "অ্যাসিঙ্ক রানটাইম টোকিও এবং আধুনিক ওয়েব ফ্রেমওয়ার্কের সমন্বয়ে ডেভেলপাররা এখন একক বাইনারিতেই পুরো ফুল-স্ট্যাক অ্যাপ্লিকেশন তৈরি করছেন।\n\nএতে সার্ভার খরচ কমার পাশাপাশি রিয়েল-টাইম ব্রেকিং নিউজ ও লাইভ সার্চ আরও দ্রুতগতির হচ্ছে।",
            "published",
            "technology",
            Some("https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            5320,
        ),
        (
            "শহরের সবুজায়ন ও নাগরিক মানসিক স্বাস্থ্য: আমাদের করণীয়",
            None,
            Some("মতামত"),
            "urban-greenery-mental-health-opinion",
            "ইট-পাথরের নগরে খোলা উদ্যান ও হাঁটার পথ তৈরি করা এখন কেবল সৌন্দর্য নয়, জনস্বাস্থ্যের প্রশ্ন।",
            "প্রতিটি ওয়ার্ডে অন্তত একটি করে উন্মুক্ত পার্ক ও জলাধার সংরক্ষণ করা গেলে শহরের তাপমাত্রা যেমন কমবে, তেমনি শিশু-কিশোরদের বিকাশও ত্বরান্বিত হবে।\n\nনগর পরিকল্পনাবিদ ও স্থানীয় সরকারকে সমন্বিতভাবে এই উদ্যোগ নিতে হবে।",
            "published",
            "opinion",
            Some("https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            4290,
        ),
        (
            "আন্তর্জাতিক চলচ্চিত্র উৎসবে প্রশংসিত বাংলাদেশের নতুন প্রজন্মের নির্মাতারা",
            None,
            Some("বিনোদন"),
            "bangladeshi-filmmakers-international-festival",
            "সমকালীন সমাজ ও মানুষের গল্প নিয়ে নির্মিত তিনটি স্বল্পদৈর্ঘ্য ও পূর্ণদৈর্ঘ্য চলচ্চিত্র জুরি পুরস্কারের তালিকায় স্থান পেয়েছে।",
            "তরুণ নির্মাতাদের মৌলিক গল্প বলার ভঙ্গি ও চিত্রগ্রহণের মুন্সিয়ানা আন্তর্জাতিক সমালোচকদের নজর কেড়েছে।\n\nআগামী মাসে দেশের প্রেক্ষাগৃহ ও ওটিটি প্ল্যাটফর্মে ছবিগুলো মুক্তি পাওয়ার কথা রয়েছে।",
            "published",
            "entertainment",
            Some("https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            6890,
        ),
        (
            "শীতকালীন সবজি ও সুষম খাদ্যাভ্যাস: পুষ্টিবিদের পরামর্শ",
            None,
            Some("জীবনযাপন"),
            "winter-vegetables-balanced-diet",
            "মৌসুমি শাকসবজি ও ফলমূল রোগ প্রতিরোধ ক্ষমতা বাড়াতে দারুণ কার্যকর।",
            "প্রতিদিনের খাদ্যতালিকায় রঙিন সবজি, পর্যাপ্ত পানি এবং হালকা শরীরচর্চা রাখলে মৌসুমি সর্দি-কাশি থেকে দূরে থাকা সহজ হয়।\n\nঅতিরিক্ত প্রক্রিয়াজাত খাবার এড়িয়ে চলার পরামর্শ দিয়েছেন বিশেষজ্ঞরা।",
            "published",
            "lifestyle",
            Some("https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80"),
            false,
            false,
            3950,
        ),
        (
            "চট্টগ্রাম বন্দরের নতুন টার্মিনালে অটোমেশন: পণ্য খালাসে সময় কমবে অর্ধেক",
            None,
            Some("প্রতিবেদন"),
            "chattogram-port-terminal-automation",
            "স্মার্ট কাস্টমস ও ডিজিটাল গেট ব্যবস্থাপনার মাধ্যমে কনটেইনার জট নিরসনের উদ্যোগ।",
            "নতুন টার্মিনাল পুরোপুরি চালু হলে আমদানি-রপ্তানি বাণিজ্যে গতি আসবে বলে আশা করছেন ব্যবসায়ীরা।\n\nএটি একটি খসড়া প্রতিবেদন যা পর্যালোচনার অপেক্ষায় রয়েছে।",
            "pending_review",
            "business",
            None,
            false,
            false,
            0,
        ),
    ];

    let mut lead_id: Option<u64> = None;
    let mut secondary_ids = Vec::new();

    for (idx, item) in articles_data.iter().enumerate() {
        let (
            title,
            subtitle,
            kicker,
            slug,
            summary,
            body,
            status,
            cat_slug,
            featured_image,
            is_breaking,
            is_featured,
            view_count,
        ) = *item;

        let published_at = if status == "published" {
            Some(now)
        } else {
            None
        };

        let article = create!(Article {
            title: title.to_string(),
            subtitle: subtitle.map(str::to_string),
            kicker: kicker.map(str::to_string),
            slug: slug.to_string(),
            summary: summary.to_string(),
            body: body.to_string(),
            status: status.to_string(),
            language: "bn".to_string(),
            featured_image: featured_image.map(str::to_string),
            image_caption: Some(format!("{title} — ফাইল ছবি")),
            image_credit: Some("Bartayan News Archive".to_string()),
            is_breaking,
            is_featured,
            view_count,
            author_id: reporter.id,
            editor_id: if status == "published" { Some(editor.id) } else { None },
            category_id: cat_ids[cat_slug],
            published_at,
        })
        .await?;

        if idx == 0 {
            lead_id = Some(article.id);
        } else if (1..=4).contains(&idx) {
            secondary_ids.push(article.id);
        }
    }

    let editor_id = editor.id as i64;
    if let Some(lid) = lead_id {
        let lid_i64 = lid as i64;
        db::query!(
            "INSERT INTO homepage_slots (section_key, slot_position, article_id, updated_by, created_at, updated_at)
             VALUES ('lead', 1, {lid_i64}, {editor_id}, {now}, {now})"
        )
        .statement()
        .await?;
    }

    for (pos, sid) in secondary_ids.iter().enumerate() {
        let pos_i32 = (pos + 1) as i32;
        let sid_i64 = *sid as i64;
        db::query!(
            "INSERT INTO homepage_slots (section_key, slot_position, article_id, updated_by, created_at, updated_at)
             VALUES ('secondary', {pos_i32}, {sid_i64}, {editor_id}, {now}, {now})"
        )
        .statement()
        .await?;
    }

    let lead_opt = lead_id.map(|id| id as i64);
    db::query!(
        "INSERT INTO breaking_news (headline, article_id, priority, is_active, created_by, created_at, updated_at)
         VALUES
         ('মেট্রোরেল ও এলিভেটেড এক্সপ্রেসওয়ে সংযোগে রাজধানীর যানজট কমার নতুন আশা', {lead_opt}, 10, true, {editor_id}, {now}, {now}),
         ('টেস্ট সিরিজে টাইগারদের ঐতিহাসিক জয়, প্রশংসায় ভাসছে তরুণ পেস আক্রমণ', NULL, 8, true, {editor_id}, {now}, {now})"
    )
    .statement()
    .await?;

    let admin_id = admin.id as i64;
    db::query!(
        "INSERT INTO audit_logs (user_id, action, subject_type, subject_id, details, created_at)
         VALUES ({admin_id}, 'system.seeded', 'Database', NULL, 'Initial newsroom RBAC, categories, and sample articles seeded', {now})"
    )
    .statement()
    .await?;

    let menu_defaults = [
        ("header", "সর্বশেষ", "Latest", "/", 0),
        ("header", "বাংলাদেশ", "Bangladesh", "/category/bangladesh", 1),
        ("header", "রাজনীতি", "Politics", "/category/politics", 2),
        ("header", "বিশ্ব", "World", "/category/world", 3),
        ("header", "বাণিজ্য", "Business", "/category/business", 4),
        ("header", "খেলা", "Sports", "/category/sports", 5),
        ("header", "বিনোদন", "Entertainment", "/category/entertainment", 6),
        ("header", "মতামত", "Opinion", "/category/opinion", 7),
        ("header", "প্রযুক্তি", "Technology", "/category/technology", 8),
        ("header", "জীবনযাপন", "Lifestyle", "/category/lifestyle", 9),
    ];

    for (location, label_bn, label_en, url, sort_order) in menu_defaults {
        db::query!(
            "INSERT INTO menu_items (location, label_bn, label_en, url, sort_order, is_active, open_in_new_tab, created_at, updated_at)
             VALUES ({location}, {label_bn}, {label_en}, {url}, {sort_order}, true, false, {now}, {now})"
        )
        .statement()
        .await?;
    }

    let setting_defaults = [
        ("default_locale", "bn"),
        ("enabled_locales", "bn,en"),
        ("site_name_bn", "বার্তায়ন নিউজ"),
        ("site_name_en", "Bartayan News"),
        ("tagline_bn", "সত্য ও ন্যায়ের পথে প্রতিদিন"),
        ("tagline_en", "Truth & Integrity Every Day"),
        ("comments_require_approval", "false"),
    ];

    for (key, value) in setting_defaults {
        db::query!(
            "INSERT INTO site_settings (key, value, created_at, updated_at)
             VALUES ({key}, {value}, {now}, {now})
             ON CONFLICT (key) DO NOTHING"
        )
        .statement()
        .await?;
    }

    Ok(())
}
