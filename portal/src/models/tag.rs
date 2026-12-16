use laravel::model::model;
use laravel::time::Timestamp;

#[model(route_key = "slug")]
pub struct Tag {
    pub id: u64,
    pub name: String,
    pub slug: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
