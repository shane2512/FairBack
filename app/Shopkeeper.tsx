import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';

function Leg({ near }: { near: boolean }) {
  return (
    <g
      transform={near ? 'rotate(-11 220 264)' : 'rotate(10 220 264)'}
      fill={near ? '#314861' : '#182637'}
    >
      <path d="M194 265 Q220 231 246 264 L237 359 Q220 381 203 359Z" />
      <g transform={near ? 'rotate(9 220 357)' : 'rotate(-8 220 357)'}>
        <path fill="#9db4cf" d="M209 432H231V462H209Z" />
        <path d="M203 357a17 17 0 0 1 34 0l-3 84h-28Z" />
        <path fill="#536c89" d="M206 433H234V442H206Z" />
        <path fill="#101d2b" d="M209 451q9 7 22-1l4 21h-67q-1-9 16-10Z" />
        <path fill="#465b73" d="M168 468h67v5h-65Z" />
      </g>
    </g>
  );
}

export default function Shopkeeper() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // The three lines of copy are centered at 0.5, 1.5 and 2.5 on this timeline.
      const timeline = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: ref.current!.closest('.story'),
          start: 'top center',
          end: 'bottom center',
          scrub: 0.25,
        },
      });
      timeline
        .fromTo(
          '[data-arm]',
          { rotation: -14, svgOrigin: '196 145' },
          { rotation: -2, duration: 0.48 },
          0,
        )
        .fromTo(
          '[data-head]',
          { rotation: -4, svgOrigin: '181 118' },
          { rotation: -12, duration: 0.55 },
          0,
        )
        .fromTo(
          '[data-payment]',
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.3 },
          0.14,
        )
        .to('[data-payment]', { opacity: 0, duration: 0.22 }, 0.76)
        .to('[data-arm]', { rotation: 4, duration: 0.56 }, 0.8)
        .to('[data-head]', { rotation: -5, duration: 0.56 }, 0.83)
        .to('[data-market]', { opacity: 1, duration: 0.25 }, 0.98)
        .fromTo(
          '[data-chart]',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.48 },
          1,
        )
        .to('[data-market]', { opacity: 0, duration: 0.23 }, 1.77)
        .to('[data-arm]', { rotation: -4, duration: 0.52 }, 1.79)
        .to('[data-head]', { rotation: -13, duration: 0.65 }, 1.82)
        .to(
          '[data-shoulder]',
          { attr: { transform: 'rotate(2)' }, duration: 0.72 },
          1.75,
        )
        .to(
          '[data-elbow]',
          { attr: { transform: 'rotate(121)' }, duration: 0.72 },
          1.75,
        )
        .to('[data-finger]', { opacity: 1, duration: 0.23 }, 2)
        .fromTo(
          '[data-options]',
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.3, stagger: 0.08 },
          2,
        )
        .to(
          '[data-shoulder]',
          { attr: { transform: 'rotate(-6)' }, duration: 0.47 },
          2.53,
        );
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <svg
      ref={ref}
      className="person"
      viewBox="-48 0 430 500"
      aria-hidden="true"
      fill="#172638"
    >
      <g>
        <Leg near={false} />
        <Leg near />
        <path
          fill="#eee4c7"
          d="M199 113Q241 118 250 173C257 225 277 255 306 282L277 296Q242 259 233 187L217 134Z"
        />
        <path
          fill="#fff3ce"
          d="M199 113Q238 110 253 173Q262 218 291 239L283 257Q246 232 236 174Z"
        />
        <g data-arm="">
          <path
            stroke="#364c64"
            strokeWidth="32"
            fill="none"
            strokeLinecap="round"
            d="M196 145L154 208"
          />
          <path
            stroke="#9ab4d1"
            strokeWidth="21"
            strokeLinecap="round"
            d="M154 208L107 157"
          />
          <g data-phone="">
            <path d="M74 122l21-7 27 49-22 6Z" />
            <path fill="#56728d" d="M80 126l14-5 19 35-13 4Z" />
            <path
              fill="#adc4de"
              d="M124 168l-10-28q-5 0-4 12l-15-8q-6 14 15 28Z"
            />
          </g>
          <path stroke="#f6e593" strokeWidth="5" d="M110 174l15-13" />
        </g>
        <path
          fill="#425a74"
          d="M165 131Q190 100 221 128L244 194L290 267Q257 291 169 282L190 208Q187 186 164 166Q154 147 165 131Z"
        />
        <path fill="#2d435b" d="M198 165L244 193L282 257L221 255Z" />
        <g data-head="">
          <circle cx="216" cy="59" r="27" />
          <circle cx="220" cy="52" r="18" fill="#243952" />
          <path d="M134 72C123 29 203 16 211 67Q215 87 186 108Z" />
          <path
            fill="#9bb5d2"
            d="M137 70Q145 44 176 63L189 83L186 99L203 120L178 134L165 108Q147 119 142 97L132 96L137 85Z"
          />
          <path d="M131 77Q159 75 169 60Q170 81 192 90L182 49L149 48Z" />
          <path d="M141 79q7-6 15 0l-13-2ZM142 84l10-2q-4 7-10 2ZM143 98l12-2q-7 6-12 2Z" />
          <circle cx="177" cy="85" r="7" fill="#abc4df" />
          <path fill="#f6e589" d="M177 89l-7 14h15Z" />
        </g>
        <path
          fill="#fff3ce"
          d="M172 126L200 111Q226 118 231 131Q201 119 184 145Z"
        />
        <g transform="rotate(12 205 136)">
          <path
            fill="none"
            stroke="#172638"
            strokeWidth="9"
            d="M186 138Q198 117 210 134L282 229"
          />
          <path fill="#192d42" d="M241 244L310 210L338 270L265 299Z" />
          <path fill="#304961" d="M241 244L310 210L317 228L290 258L250 262Z" />
          <path fill="#f5e498" d="M281 250l11-5 4 10-11 5Z" />
        </g>
        <g transform="translate(206 146)">
          <g data-shoulder="" transform="rotate(-20)">
            <path
              stroke="#526b87"
              strokeWidth="33"
              strokeLinecap="round"
              d="M0 0V75"
            />
            <g transform="translate(0 75)">
              <g data-elbow="" transform="rotate(120)">
                <path
                  stroke="#a5bdd8"
                  strokeWidth="22"
                  strokeLinecap="round"
                  d="M0 0V76"
                />
                <path
                  fill="#a5bdd8"
                  d="M-10 70q-7 8-6 19l6-4q0 16 7 16Q12 98 10 70Z"
                />
                <path
                  data-finger=""
                  opacity="0"
                  stroke="#a5bdd8"
                  strokeWidth="8"
                  strokeLinecap="round"
                  d="M1 95L-3 114"
                />
                <path stroke="#f6e593" strokeWidth="6" d="M-12 64H12" />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g
        fontFamily="Inter Variable,sans-serif"
        textAnchor="middle"
        fontWeight="700"
        fontSize="26"
      >
        <g data-payment="" data-cue="">
          <path
            fill="#f6f092"
            d="M16 8H112V93l-12-7-12 7-12-7-12 7-12-7-12 7-12-7-12 7Z"
          />
          <text x="64" y="42">
            SOL
          </text>
          <path
            d="M50 60l10 10 20-21"
            stroke="#172638"
            strokeWidth="6"
            fill="none"
          />
        </g>
        <g data-market="" data-cue="" opacity="0">
          <circle cx="42" cy="37" r="26" fill="#f6f092" />
          <text x="42" y="48" fontSize="34">
            ₹
          </text>
          <path
            data-chart=""
            d="M-1 110L26 83L48 97L76 71L94 80"
            pathLength="1"
            strokeDasharray="1"
            stroke="#536c89"
            fill="none"
            strokeWidth="9"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
        <g data-cue="">
          <g data-options="" opacity="0">
            <rect x="1" y="9" width="108" height="42" rx="9" fill="#f6f092" />
            <text x="55" y="39">
              SOL
            </text>
          </g>
          <g data-options="" opacity="0">
            <rect x="1" y="56" width="108" height="42" rx="9" fill="#a5bdd8" />
            <text x="55" y="86">
              USDC
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
}
