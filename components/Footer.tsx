export default function Footer() {
  return (
    <footer className="border-t border-line py-[30px] text-sm text-muted">
      <div className="wrap flex flex-wrap justify-between gap-4">
        <span className="font-serif text-lg text-muted">
          © 2026 Fatin Nooraina
        </span>
        <span className="text-sm text-muted">
          Also building{" "}
          <a
            href="https://pixelkraf.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-serif text-lg text-brown-deep italic hover:underline"
          >
            Pixelkraf
          </a>
        </span>
      </div>
    </footer>
  );
}
