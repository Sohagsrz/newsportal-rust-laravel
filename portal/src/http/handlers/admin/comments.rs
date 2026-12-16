use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Comment, CommentPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct ModerateCommentInput {
    #[validate(required)]
    pub status: String,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(CommentPolicy::moderate, ()).await?;

    let comments = Comment::query()
        .with((Comment::user, Comment::article))
        .order_by(Comment::created_at.desc())
        .limit(100)
        .get()
        .await?;

    Ok(inertia::render("Admin/Comments/Index", props! { comments }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut comment: Comment,
    Valid(input): Valid<ModerateCommentInput>,
) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::moderate, ()).await?;

    let status = match input.status.as_str() {
        "approved" | "pending" | "hidden" => input.status,
        _ => return Err(laravel::Error::msg("Invalid comment status")),
    };

    update!(comment { status }).await?;

    audit::record(
        Some(user.id),
        "comment.moderated",
        "Comment",
        Some(comment.id),
        Some(&comment.status),
    )
    .await?;

    Ok(redirect!(index).with("status", "Comment status updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    comment: Comment,
) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::moderate, ()).await?;

    let id = comment.id;
    comment.delete().await?;

    audit::record(Some(user.id), "comment.deleted", "Comment", Some(id), None).await?;

    Ok(redirect!(index).with("status", "Comment deleted."))
}
