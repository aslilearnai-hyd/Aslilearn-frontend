/** Stands where somebody makes an account or pays. The texts are pages of the public site, so they open beside this one. */
export const Legal = ({ start }: { start: string }) => (
  <p className="soft legal">{start} you agree to the <a className="link" href="/terms-of-use" target="_blank" rel="noreferrer">terms of use</a> and the <a className="link" href="/privacy-policy" target="_blank" rel="noreferrer">privacy policy</a>.</p>
);
