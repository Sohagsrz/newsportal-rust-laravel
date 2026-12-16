use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("homepage_slots", |table| {
            table.id();
            table.string("section_key");
            table.integer("slot_position");
            table.foreign_id("article_id").constrained().cascade_on_delete();
            table.foreign_id("updated_by").nullable().references("users").null_on_delete();
            table.timestamps();

            table.unique(["section_key", "slot_position"]);
        })
        .await?;

    tx.schema()
        .create("breaking_news", |table| {
            table.id();
            table.string("headline");
            table.foreign_id("article_id").nullable().constrained().null_on_delete();
            table.integer("priority").default(1);
            table.boolean("is_active").default(true);
            table.timestamp("expires_at").nullable();
            table.foreign_id("created_by").references("users").cascade_on_delete();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("audit_logs", |table| {
            table.id();
            table.foreign_id("user_id").nullable().constrained().null_on_delete();
            table.string("action");
            table.string("subject_type");
            table.big_integer("subject_id").nullable();
            table.text("details").nullable();
            table.timestamp("created_at");

            table.index(["subject_type", "subject_id"]);
            table.index(["created_at"]);
        })
        .await
}
