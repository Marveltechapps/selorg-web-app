"use client";

import { brand } from "@/brands";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#f7f7f2",
          color: "#1c1f17",
        }}
      >
        <div style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ margin: "0 0 20px", color: "#5c6156", lineHeight: 1.5 }}>
            {`${brand.name} hit an unexpected error. You can try again, or go back home.`}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginRight: 8,
              height: 44,
              padding: "0 18px",
              border: 0,
              borderRadius: 12,
              background: "#3d6b2c",
              color: "#fff",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          <a
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: 44,
              padding: "0 18px",
              borderRadius: 12,
              border: "1px solid #d9dccf",
              color: "#1c1f17",
              fontWeight: 800,
              textDecoration: "none",
            }}
          >
            Back to home
          </a>
        </div>
      </body>
    </html>
  );
}
