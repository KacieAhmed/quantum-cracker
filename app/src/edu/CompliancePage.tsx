import { COMPLIANCE_SECTIONS, EDITION_TITLE } from "./eduContent";

/** The About/Compliance page: the edition's scope, in plain language. */
export function CompliancePage() {
  return (
    <section aria-label="About and compliance">
      <div className="card compliance-page">
        <div className="card-title-row">
          <h2>About & compliance — {EDITION_TITLE}</h2>
        </div>
        {COMPLIANCE_SECTIONS.map((section) => (
          <div key={section.heading} className="compliance-section">
            <h3>{section.heading}</h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 48)} className="note">
                {paragraph}
              </p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
