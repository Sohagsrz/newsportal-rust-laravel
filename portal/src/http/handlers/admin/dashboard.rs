use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Article, ArticlePolicy, AuditLog, BreakingNews, User};

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ArticlePolicy::view_any, ()).await?;

    let stats_row = db::query!(
        "SELECT
            COUNT(*) FILTER (WHERE status = 'published') AS published_count,
            COUNT(*) FILTER (WHERE status = 'pending_review') AS pending_count,
            COUNT(*) FILTER (WHERE status = 'draft') AS draft_count,
            COALESCE(SUM(view_count), 0)::bigint AS total_views
         FROM articles"
    )
    .select_one()
    .await?
    .expect("aggregate row");

    let published_count: i64 = stats_row.try_get("published_count")?;
    let pending_count: i64 = stats_row.try_get("pending_count")?;
    let draft_count: i64 = stats_row.try_get("draft_count")?;
    let total_views: i64 = stats_row.try_get("total_views")?;

    let active_breaking = BreakingNews::query()
        .filter(BreakingNews::is_active.eq(true))
        .count()
        .await?;

    let pending_articles = Article::query()
        .filter(Article::status.eq("pending_review"))
        .with((Article::category, Article::author))
        .order_by(Article::updated_at.desc())
        .limit(6)
        .get()
        .await?;

    let recent_articles = Article::query()
        .with((Article::category, Article::author))
        .order_by(Article::updated_at.desc())
        .limit(8)
        .get()
        .await?;

    let recent_logs = AuditLog::query()
        .with(AuditLog::user)
        .order_by(AuditLog::created_at.desc())
        .limit(8)
        .get()
        .await?;

    Ok(inertia::render(
        "Admin/Dashboard",
        props! {
            stats => json!({
                "published": published_count,
                "pending": pending_count,
                "drafts": draft_count,
                "totalViews": total_views,
                "activeBreaking": active_breaking,
            }),
            pendingArticles => pending_articles,
            recentArticles => recent_articles,
            recentLogs => recent_logs,
        },
    ))
}
