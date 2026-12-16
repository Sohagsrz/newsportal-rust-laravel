use laravel::db;
use laravel::http::Response;
use laravel::prelude::*;

use crate::models::Ad;

pub async fn click(ad: Ad) -> laravel::Result<Redirect> {
    let aid = ad.id as i64;
    db::query!("UPDATE ads SET clicks = clicks + 1 WHERE id = {aid}")
        .statement()
        .await?;

    let target = ad
        .target_url
        .filter(|u| !u.trim().is_empty())
        .unwrap_or_else(|| "/".to_string());

    Ok(Redirect::to(target))
}

pub async fn impression(ad: Ad) -> laravel::Result<Response> {
    let aid = ad.id as i64;
    db::query!("UPDATE ads SET impressions = impressions + 1 WHERE id = {aid}")
        .statement()
        .await?;

    Ok(Response::new("").with_status(204))
}
