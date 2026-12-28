import { Tiles } from '../kit/basics';
import { Go, PageTop } from './Parts';
import { Pic } from './Pic';
import { FOLLOW, Site } from './Site';

export default function Contact() {
  return (
    <Site path="/contact" title="Contact Us | AsliLearn.ai" description="Get in touch with AsliLearn AI for support, partnerships, or general inquiries.">
      <PageTop picture="talk" title="Contact Us" acts={<Go to="/" look="plain">Back to home</Go>}>
        Get in touch with AsliLearn AI for support, partnerships, or general inquiries.</PageTop>
      <section className="site-wide site-body">
        <h2>Ways to reach us</h2>
        <Tiles as="ul" className="site-cards site-four site-reach">
          <li><a className="card" href="mailto:info@aslilearn.ai"><Pic name="note" big /><b>info@aslilearn.ai</b>
            <span className="soft">Write to us</span></a></li>
          {FOLLOW.map(([name, href, Icon]) => (
            <li key={name}><a className="card" href={href} target="_blank" rel="noopener noreferrer"><Icon aria-hidden="true" /><b>{name}</b>
              <span className="soft">Message us on {name}</span></a></li>))}
        </Tiles>
        <p className="site-tip"><Pic name="bulb" /><span>For account or technical support, please sign in and use in-app help where available, or message
          us on the channels above.</span></p>
      </section>
    </Site>
  );
}
