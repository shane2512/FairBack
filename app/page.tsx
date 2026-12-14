'use client';
import { useEffect, useState } from 'react';
import { Brand, Connect, Notice, example } from './shared';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './landing.css';

const steps = [
  ['Find', 'Paste the signature of the original SOL payment.'],
  ['Verify', 'FairBack checks who paid, how much and when.'],
  ['Compare', 'See the rupee value at the time of sale and today.'],
  ['Refund', 'Return the original value in USDC or the same amount of SOL.'],
  ['Share', 'Send the customer a receipt they can open without a wallet.'],
];
const policies = [
  [
    'Same money back',
    'Return the original rupee value in USDC, even if SOL has moved.',
  ],
  [
    'Same tokens back',
    'Return exactly the amount of SOL the customer paid. Its rupee value can change.',
  ],
];
export default function Landing() {
  const [chapter, setChapter] = useState('');
  const [active, set] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.08, anchors: true });
    const tick = (s: number) => lenis.raf(s * 1000);
    gsap.ticker.add(tick);
    lenis.on('scroll', ScrollTrigger.update);
    const ctx = gsap.context(() => {
      gsap.utils
        .toArray<HTMLElement>('.reveal')
        .forEach((el) =>
          gsap.from(el, {
            opacity: 0,
            y: 30,
            filter: 'blur(7px)',
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 95%', once: true },
          }),
        );
      gsap.utils.toArray<HTMLElement>('section[id]').forEach((el, i) =>
        ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => {
            if (self.isActive) setChapter('0' + (i + 1) + '   ' + el.id);
            else setChapter((c) => (c.endsWith(el.id) ? '' : c));
          },
        }),
      );
      gsap.fromTo(
        '.person',
        { y: 20 },
        {
          y: -20,
          scrollTrigger: {
            trigger: '.story',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
      gsap.from('.end .brand', {
        opacity: 0,
        filter: 'blur(12px)',
        scrollTrigger: {
          trigger: '.end',
          start: 'top 92%',
          end: 'bottom bottom',
          scrub: 0.8,
        },
      });
      gsap.utils.toArray<HTMLElement>('.question').forEach((el) =>
        gsap
          .timeline({
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              end: 'bottom 5%',
              scrub: 0.45,
            },
          })
          .from(el, { opacity: 0, filter: 'blur(9px)' })
          .to(el, { opacity: 0, filter: 'blur(9px)' }, 1),
      );
    });
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return (
    <main className="landing">
      <div aria-hidden="true" className="chapter">
        {chapter}
      </div>
      <div className="hero">
        <header>
          <Brand />
          <nav>
            {['Why', 'Steps', 'Timing', 'Receipt', 'Options'].map((x) => (
              <a key={x} href={'#' + x}>
                {x}
              </a>
            ))}
          </nav>
          <Connect />
        </header>
        <div className="headline">
          <h1>
            Paid in crypto,
            <br />
            returned fairly.
          </h1>
          <p>
            Price moved since the sale? See both refund
            <br /> options before you send.
          </p>
          <a className="link" href={example}>
            See example receipt
          </a>
        </div>
        <div className="scene" aria-hidden="true">
          <div className="stepsMask" />
          <img alt="" src="/shop.webp" />
        </div>
        <Notice />
      </div>
      <div className="paper">
        <div className="stripes" />
        <section id="Why">
          <h2 className="center reveal">
            What if SOL changes
            <br /> after the sale?
          </h2>
          <div className="story">
            <div>
              {[
                ['The customer paid in SOL.', 'What was it worth?'],
                ['The price has moved.', 'What is it worth now?'],
                ['You decide what to return.', 'Value or quantity?'],
              ].map(([p, h]) => (
                <div key={p} className="question">
                  <p>{p}</p>
                  <h2>{h}</h2>
                </div>
              ))}
            </div>
            <div className="person" aria-hidden="true" />
          </div>
          <div className="center reveal">
            <h2>
              One payment.
              <br />
              Two ways to
              <br />
              make it right.
            </h2>
            <a className="pill secondary" href="#Options">
              Compare options
            </a>
          </div>
        </section>
      </div>
      <div className="stripes reverse" />
      <section id="Steps">
        <div className="split reveal">
          <h2>
            From payment
            <br />
            to receipt.
          </h2>
          <p>
            Connect the shop wallet that received the payment. FairBack checks
            the transfer and prepares a refund to the original payer.
          </p>
        </div>
        <div className="panels">
          {steps.map(([title, body], i) => (
            <button
              key={title}
              aria-label={title}
              aria-pressed={active === i}
              onClick={() => set(i)}
              onMouseEnter={() => set(i)}
              onFocus={() => set(i)}
            >
              <b>{active === i ? title : title[0]}</b>
              {active === i && <span>{body}</span>}
            </button>
          ))}
        </div>
      </section>
      <section id="Timing" className="split reveal">
        <div>
          <h2>
            A minute to
            <br />
            review the price.
          </h2>
          <p>
            Check the amount, recipient and fees before signing. If your quote
            expires, refresh it for the latest price.
          </p>
          <Connect />
        </div>
        <div className="oval">
          <b>60</b>seconds
        </div>
      </section>
      <div className="paper">
        <div className="stripes" />
        <section id="Receipt" className="center reveal">
          <h2>Proof of the refund.</h2>
          <p>
            Both transactions, the refund policy and the amounts in one public
            receipt. Your customer can open it without a wallet.
          </p>
          <a className="pill secondary" href={example}>
            See example receipt
          </a>
          <a className="feature" href={example}>
            <span aria-hidden="true">
              {'FAIR'.split('').map((c) => (
                <b key={c}>{c}</b>
              ))}
            </span>
            <strong>
              See a FairBack receipt
              <br />
              <u>on devnet ↗</u>
            </strong>
          </a>
        </section>
        <section id="Options">
          <h2 className="reveal">
            What does your
            <br />
            customer get back?
          </h2>
          <div className="policies">
            {policies.map(([t, p]) => (
              <article key={t}>
                <b aria-hidden="true">{t === policies[0][0] ? '₹' : '◎'}</b>
                <h3>{t}</h3>
                <p>{p}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <div className="stripes reverse" />
      <section className="split reveal">
        <div>
          <h2>Find a payment.</h2>
          <p>Use the wallet that received the customer’s SOL.</p>
        </div>
        <Connect />
      </section>
      <div className="end">
        <div className="footLinks">
          <Brand />
          <Notice />
          <a className="link" href={example}>
            See example receipt
          </a>
        </div>
        <Brand />
      </div>
    </main>
  );
}
