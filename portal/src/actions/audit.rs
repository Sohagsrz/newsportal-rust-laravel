use laravel::db;
use laravel::time::Timestamp;

pub async fn record(
    user_id: Option<u64>,
    action: &str,
    subject_type: &str,
    subject_id: Option<u64>,
    details: Option<&str>,
) -> laravel::Result<()> {
    let uid = user_id.map(|id| id as i64);
    let sid = subject_id.map(|id| id as i64);
    let created_at = Timestamp::from(laravel::now());

    db::query!(
        "INSERT INTO audit_logs (user_id, action, subject_type, subject_id, details, created_at)
         VALUES ({uid}, {action}, {subject_type}, {sid}, {details}, {created_at})"
    )
    .statement()
    .await?;

    Ok(())
}
