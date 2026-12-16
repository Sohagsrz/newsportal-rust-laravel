use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("categories", |table| {
            table.id();
            table.string("name");
            table.string("name_bn");
            table.string("slug").unique();
            table.string("description").nullable();
            table.integer("sort_order").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("tags", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("articles", |table| {
            table.id();
            table.string("title");
            table.string("subtitle").nullable();
            table.string("kicker").nullable();
            table.string("slug").unique();
            table.text("summary");
            table.text("body");
            table.string("status").default("draft");
            table.string("language").default("bn");
            table.string("featured_image").nullable();
            table.string("image_caption").nullable();
            table.string("image_credit").nullable();
            table.boolean("is_breaking").default(false);
            table.boolean("is_featured").default(false);
            table.big_integer("view_count").default(0);
            table.foreign_id("author_id").references("users").cascade_on_delete();
            table.foreign_id("editor_id").nullable().references("users").null_on_delete();
            table.foreign_id("category_id").constrained().restrict_on_delete();
            table.timestamp("published_at").nullable();
            table.timestamp("scheduled_at").nullable();
            table.timestamps();

            table.index(["status", "published_at"]);
            table.index(["category_id", "status"]);
            table.index(["is_breaking"]);
            table.index(["is_featured"]);
        })
        .await?;

    tx.schema()
        .create("article_tag", |table| {
            table.foreign_id("article_id").constrained().cascade_on_delete();
            table.foreign_id("tag_id").constrained().cascade_on_delete();
            table.primary(["article_id", "tag_id"]);
        })
        .await?;

    tx.schema()
        .create("article_revisions", |table| {
            table.id();
            table.foreign_id("article_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("title");
            table.text("summary");
            table.text("body");
            table.string("status");
            table.string("note").nullable();
            table.timestamp("created_at");
        })
        .await
}
