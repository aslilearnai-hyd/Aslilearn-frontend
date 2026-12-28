import type { ReactNode } from 'react';
import { PageTop } from './Parts';
import { Pic, type PicName } from './Pic';
import { Site, To } from './Site';

const Mail = () => <a className="link" href="mailto:info@aslilearn.ai">info@aslilearn.ai</a>;

function Policy({ parts }: { parts: { id: string; picture: PicName; title: string; text: ReactNode }[] }) {
  return (
    <div className="site-wide site-body site-policy">
      <nav aria-label="On this page">{parts.map((p) => <a key={p.id} href={`#${p.id}`}><Pic name={p.picture} />{p.title}</a>)}</nav>
      <div className="card">{parts.map((p) => <section key={p.id} id={p.id}><h2>{p.title}</h2><p>{p.text}</p></section>)}</div>
    </div>
  );
}

export const Privacy = () => (
  <Site path="/privacy-policy" title="Privacy Policy | AsliLearn.ai"
    description="How AsliLearn.ai and Heyansh Edu Media Pvt. Ltd. collect, use and protect personal information on the learning platform.">
    <PageTop picture="gate" title="Privacy Policy">
      How AsliLearn.ai collects, uses and protects information when you use our learning platform.</PageTop>
    <Policy parts={[
      { id: 'collect', picture: 'idcard', title: 'Information we collect', text: <>We may collect account details you provide (such as name and email),
        school and role information, usage data to improve the product, and content you submit through the platform as part of your learning
        experience.</> },
      { id: 'use', picture: 'shield', title: 'How we use information', text: <>We use this information to operate and improve AsliLearn.ai, personalise
        learning features, communicate about your account or demo requests, support schools and teachers, and comply with legal obligations where
        applicable.</> },
      { id: 'contact', picture: 'chat', title: 'Contact', text: <>For privacy-related questions, email <Mail /> or use
        our <To className="link" href="/book-a-demo">Book a Demo</To> form.</> },
    ]} />
  </Site>
);

export const Terms = () => (
  <Site path="/terms-of-use" title="Terms of Use | AsliLearn.ai"
    description="Terms governing use of AsliLearn.ai educational services operated by Heyansh Edu Media Pvt. Ltd.">
    <PageTop picture="gate" title="Terms of Use">These terms govern your use of AsliLearn.ai and its educational services.</PageTop>
    <Policy parts={[
      { id: 'use', picture: 'okay', title: 'Use of platform', text: <>You agree to use the platform responsibly and comply with applicable laws, school
        policies and these terms. Content and tools are provided for educational purposes.</> },
      { id: 'accounts', picture: 'shield', title: 'Accounts and access', text: <>You are responsible for safeguarding your login credentials and all
        actions taken under your account. Schools may control institutional accounts and access.</> },
      { id: 'updates', picture: 'note', title: 'Updates to terms', text: <>We may update these terms periodically. Continued use indicates acceptance of
        revised terms. Questions: <Mail />. See also our <To className="link" href="/privacy-policy">Privacy Policy</To>.</> },
    ]} />
  </Site>
);
