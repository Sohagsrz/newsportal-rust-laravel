use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Permission, Role, RolePolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct SyncRolePermissionsInput {
    pub permission_ids: Vec<u64>,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(RolePolicy::manage, ()).await?;

    let roles = Role::query()
        .with(Role::permissions)
        .order_by(Role::id.asc())
        .get()
        .await?;

    let permissions = Permission::query()
        .order_by(Permission::group_name.asc())
        .order_by(Permission::id.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Admin/Roles/Index",
        props! { roles, permissions },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    role: Role,
    Valid(input): Valid<SyncRolePermissionsInput>,
) -> laravel::Result<Redirect> {
    user.authorize(RolePolicy::manage, ()).await?;

    let rid = role.id as i64;
    db::query!("DELETE FROM role_has_permissions WHERE role_id = {rid}")
        .statement()
        .await?;

    for pid in input.permission_ids {
        let pid_i64 = pid as i64;
        db::query!(
            "INSERT INTO role_has_permissions (role_id, permission_id) VALUES ({rid}, {pid_i64}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    audit::record(
        Some(user.id),
        "role.permissions_synced",
        "Role",
        Some(role.id),
        Some(&role.name),
    )
    .await?;

    Ok(redirect!(index).with("status", format!("Permissions updated for {}.", role.name)))
}
