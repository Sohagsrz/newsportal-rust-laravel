use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("video_items", |table| {
            table.id();
            table.string("title");
            table.string("title_en").nullable();
            table.string("video_url");
            table.string("thumbnail_url");
            table.string("duration").nullable();
            table.integer("sort_order").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "sort_order"]);
        })
        .await?;

    tx.schema()
        .create("photo_galleries", |table| {
            table.id();
            table.string("title");
            table.string("title_en").nullable();
            table.string("image_url");
            table.string("caption").nullable();
            table.string("photographer").nullable();
            table.integer("sort_order").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "sort_order"]);
        })
        .await?;

    tx.schema()
        .create("polls", |table| {
            table.id();
            table.string("question");
            table.string("question_en").nullable();
            table.string("option_a");
            table.string("option_b");
            table.string("option_c").nullable();
            table.integer("votes_a").default(0);
            table.integer("votes_b").default(0);
            table.integer("votes_c").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await
}
