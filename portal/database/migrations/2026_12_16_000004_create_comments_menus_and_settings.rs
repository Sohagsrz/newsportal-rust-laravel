use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("comments", |table| {
            table.id();
            table.foreign_id("article_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.text("body");
            table.string("status").default("approved");
            table.timestamps();

            table.index(["article_id", "status"]);
        })
        .await?;

    tx.schema()
        .create("menu_items", |table| {
            table.id();
            table.string("location").default("header");
            table.string("label_bn");
            table.string("label_en");
            table.string("url");
            table.integer("sort_order").default(0);
            table.boolean("is_active").default(true);
            table.boolean("open_in_new_tab").default(false);
            table.timestamps();

            table.index(["location", "sort_order"]);
        })
        .await?;

    tx.schema()
        .create("site_settings", |table| {
            table.id();
            table.string("key").unique();
            table.text("value");
            table.timestamps();
        })
        .await
}
