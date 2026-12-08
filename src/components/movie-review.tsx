import { Star } from "lucide-react";
import type { MovieReview } from "@/lib/catalog-extras";

const previewLength = 280;
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

function excerpt(content: string) {
  const characters = Array.from(content);
  if (characters.length <= previewLength) return null;

  const prefix = characters.slice(0, previewLength).join("");
  const lastSpace = prefix.search(/\s+\S*$/u);
  const preview = lastSpace >= prefix.length - 40 ? prefix.slice(0, lastSpace) : prefix;
  return preview.trimEnd() + "…";
}

export function MovieReviewCard({ review }: { review: MovieReview }) {
  const author = review.author.trim() || "TMDB reviewer";
  const content = review.content.trim();
  const preview = excerpt(content);
  const date = review.created_at ? new Date(review.created_at) : null;
  const dateLabel = date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : null;
  const rating = review.author_details?.rating;

  return <article className="review-card">
    <header className="review-header">
      <span className="review-initial" aria-hidden="true">{Array.from(author)[0].toLocaleUpperCase("en")}</span>
      <div className="review-author">
        <h3>{author}</h3>
        {dateLabel && <time className="muted" dateTime={review.created_at}>{dateLabel}</time>}
      </div>
      {typeof rating === "number" && rating > 0 && rating <= 10 && <span className="review-rating">
        <Star size={15} fill="currentColor" aria-hidden="true" /> <span className="sr-only">Rated </span>{rating}/10
      </span>}
    </header>
    <p className={preview ? "review-text review-preview" : "review-text"}>{preview ?? content}</p>
    {preview && <details className="review-disclosure">
      <summary className="text-button">
        <span className="review-read-full">Read full review</span>
        <span className="review-show-less">Show less</span>
      </summary>
      <p className="review-text">{content}</p>
    </details>}
  </article>;
}
