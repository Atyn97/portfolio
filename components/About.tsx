import Process from "@/components/Process";

export default function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-heading">
      <div className="wrap">
        <div className="about-grid">
          <div>
            <div className="kicker">About</div>
            <h2 id="about-heading">
              Engineer who designs, designer who ships
            </h2>
            <p>
              I&apos;m Fatin Nooraina binti Mohamad Azhar, a freelance full-stack
              software engineer and UI/UX designer based in Shah Alam, Selangor.
              I studied Mechatronics, Robotics and Automation Engineering at
              THWS in Germany, and I like working across the whole product:
              understanding the problem, designing the interface in Figma, and
              building the frontend, backend and deployment.
            </p>
            <p>
              Since 2024 I&apos;ve been the main developer and UI/UX designer of
              KICoPro, an AI copilot that turns plain language into process
              diagrams. Through Pixelkraf, my freelance practice, I also build
              websites and handle IT projects for Malaysian companies.
            </p>
          </div>

          <div className="facts">
            <div className="fact">
              <span className="ic" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <div>
                <b>Languages</b>
                <span>Malay (native), English, German</span>
              </div>
            </div>

            <div className="fact">
              <span className="ic" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 10 12 5 2 10l10 5 10-5z" />
                  <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
                </svg>
              </span>
              <div>
                <b>Education</b>
                <span>
                  B.Eng. Mechatronics, Robotics &amp; Automation, THWS Germany,
                  2017–2021
                </span>
              </div>
            </div>

            <div className="fact">
              <span className="ic" aria-hidden="true">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                </svg>
              </span>
              <div>
                <b>Design &amp; build</b>
                <span>
                  Figma for UI/UX, React, Angular, React Native, Node.js and
                  AI/LLM integration
                </span>
              </div>
            </div>
          </div>
        </div>

        <Process />
      </div>
    </section>
  );
}
