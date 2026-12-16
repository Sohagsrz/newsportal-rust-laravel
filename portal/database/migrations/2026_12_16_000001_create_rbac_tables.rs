use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("designation").nullable();
            table.text("bio").nullable();
            table.string("avatar_url").nullable();
            table.boolean("is_active").default(true);
        })
        .await?;

    tx.schema()
        .create("roles", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.string("description").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("permissions", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.string("group_name");
            table.string("description").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("role_has_permissions", |table| {
            table.foreign_id("role_id").constrained().cascade_on_delete();
            table.foreign_id("permission_id").constrained().cascade_on_delete();
            table.primary(["role_id", "permission_id"]);
        })
        .await?;

    tx.schema()
        .create("user_has_roles", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("role_id").constrained().cascade_on_delete();
            table.primary(["user_id", "role_id"]);
        })
        .await
}
