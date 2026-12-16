use laravel::auth::Authenticated;
use laravel::http::{Json, UploadedFile};
use laravel::prelude::*;
use laravel::validation::Valid;
use serde_json::{Value, json};
use tokio::fs;

use crate::models::{ArticlePolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UploadImageInput {
    #[validate(required, image, max_kilobytes(8192))]
    pub file: UploadedFile,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UploadImageInput>,
) -> laravel::Result<Json<Value>> {
    user.authorize(ArticlePolicy::create, ()).await?;

    let ext = input.file.extension().unwrap_or("jpg");
    let filename = format!("{}.{ext}", laravel::str::uuid());

    fs::create_dir_all("public/uploads").await?;
    let bytes = input.file.bytes().await?;
    fs::write(format!("public/uploads/{filename}"), bytes).await?;

    Ok(Json(json!({
        "url": format!("/uploads/{filename}")
    })))
}
