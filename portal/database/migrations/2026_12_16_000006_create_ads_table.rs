use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("ads", |table| {
            table.id();
            table.string("title");
            table.string("advertiser").nullable();
            table.string("placement");
            table.string("ad_type").default("image");
            table.string("image_url").nullable();
            table.string("target_url").nullable();
            table.text("html_code").nullable();
            table.timestamp("starts_at").nullable();
            table.timestamp("ends_at").nullable();
            table.integer("priority").default(1);
            table.big_integer("impressions").default(0);
            table.big_integer("clicks").default(0);
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["placement", "is_active"]);
        })
        .await
}
