
const { useEffect, useMemo, useRef, useState } = React;
const {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell
} = Recharts;

const COLORS = {
  bg: "#ffffff",
  text: "#2a1422",
  muted: "#6b5a66",
  accent: "#4c1c4f",
  accent2: "#bf85b4",
  accent3: "#d74b48",
  lightGrey: "#eef1f2",
  greyBar: "#b7c0c3",
  line: "#e8dde6"
};

// doesn't go out of bounds
function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

// allows to move smoothly between two values when scrolling. 
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// slow fast slow type animation.

//allows for fading
function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// controlls when something fades in , stays, and fades out!
function bandOpacity(progress, start, end, feather = 0.08) {
  if (progress <= start - feather || progress >= end + feather) return 0;
  if (progress >= start && progress <= end) return 1;
  if (progress < start) return smoothstep(start - feather, start, progress);
  return 1 - smoothstep(end, end + feather, progress);
}

function sectionProgress(el) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const scrollable = Math.max(1, rect.height - window.innerHeight);
  return clamp((-rect.top) / scrollable);
}

function useWindowScroll() {
  const [scrollY, setScrollY] = useState(window.scrollY || 0);
  useEffect(() => {
    let raf = null;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
        raf = null;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return scrollY;
}

function useSectionProgress(ref, deps = []) {
  const scrollY = useWindowScroll();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => setProgress(sectionProgress(ref.current));
    update();
  }, [scrollY, ref, ...deps]);
  return progress;
}

function FadeCard({ style = {}, opacity = 1, y = 0, x = 0, children, className = "" }) {
  return (
    <div
      className={`absolute-card ${className}`}
      style={{
        opacity,
        transform: `translate(${x}px, ${y}px)`,
        ...style
      }}
    >
      {children}
    </div>
  );
}

function IntroSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);

  const op1 = bandOpacity(progress, 0.02, 0.28);
  const op2 = bandOpacity(progress, 0.32, 0.56);
  const op3 = bandOpacity(progress, 0.62, 0.9);

  

  return (
    <section ref={ref} className="story-section tall-220">
      <div className="sticky-pane">
        <div className="center-stage">
          <FadeCard
            opacity={op1}
            y={lerp(20, -10, progress)}
            style={{ left: "50%", top: "18%", transformOrigin: "center", translate: "-50% 0", textAlign: "center" }}
          >
            <p className="kicker">(this is still a prototype)</p>
            <h1 className="display-xl">As we speak, 50 million people are currently living in modern-day slavery.</h1>
            <p className="body-lg" style={{ marginTop: "1rem" }}><strong>28 million of these individuals are in forced labor.</strong></p>
          </FadeCard>

          <FadeCard
            opacity={op2}
            x={lerp(24, 0, progress)}
            style={{ left: "12%", top: "28%", maxWidth: "720px" }}
          >
            <p className="display-lg">Forced labor happens when people are made to work against their will.</p>
            <p className="body-lg" style={{ marginTop: "0.75rem" }}>
              This is often through force, deception, or coercion.
            </p>
          </FadeCard>

          <FadeCard
            opacity={op3}
            y={lerp(18, 0, progress)}
            style={{ left: "50%", top: "40%", translate: "-50% 0", textAlign: "center", maxWidth: "760px" }}
          >
            <p className="display-lg">But who do these victims tend to be?</p>
          </FadeCard>
        </div>
      </div>
    </section>
  );
}

function GenderSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);
  const introOpacity = bandOpacity(progress, 0.02, 0.28);
  const cardsOpacity = bandOpacity(progress, 0.22, 0.7);
  const exitOpacity = 1 - smoothstep(0.74, 0.94, progress);

  return (
    <section ref={ref} className="story-section tall-220">
      <div className="sticky-pane">
        <div className="center-stage">
          <FadeCard
            opacity={introOpacity * exitOpacity}
            y={lerp(24, 0, progress)}
            style={{ left: "50%", top: "12%", translate: "-50% 0", textAlign: "center", maxWidth: "840px" }}
          >
            <p className="kicker"></p>
            <h2 className="display-lg">Of the labor trafficking victims identified in the Counter Trafficking Data Collaborative (CTDC) dataset, victims were:</h2>
          </FadeCard>

          <div
            className="gender-row"
            style={{
              opacity: cardsOpacity * exitOpacity,
              transform: `translateX(-50%) translateY(${lerp(24, 0, progress)}px)`
            }}
          >
            {window.GENDER_SUMMARY.map((item, index) => (
              <div
                className="gender-card"
                key={item.label}
                style={{
                  opacity: cardsOpacity * exitOpacity,
                  transform: `translateY(${lerp(30 - index * 6, 0, smoothstep(0.18, 0.42, progress))}px)`
                }}
              >
                <div className="gender-symbol">{item.symbol}</div>
                <div className="gender-percent">{item.percent}%</div>
                <div className="gender-label">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PyramidTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const raw = payload[0].payload;
  const gender = payload[0].dataKey === "Male" ? "Male" : "Female";
  const count = gender === "Male" ? raw.maleCount : raw.femaleCount;
  const pctAll = gender === "Male" ? raw.malePctAll : raw.femalePctAll;
  const withinAge = gender === "Male" ? raw.maleWithinAge : raw.femaleWithinAge;

  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${COLORS.line}`,
        borderRadius: "18px",
        padding: "12px 14px",
        boxShadow: "0 10px 28px rgba(76, 28, 79, 0.10)"
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 6 }}>{label} · {gender}</div>
      <div style={{ color: COLORS.muted, lineHeight: 1.5 }}>
        <div>{pctAll.toFixed(2)}% population of all recorded labor trafficking cases</div>
        <div>{withinAge.toFixed(2)}% within this age group</div>
        <div>Count: {count.toLocaleString()}</div>
      </div>
    </div>
  );
}

function PyramidSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);
  const showNote = smoothstep(0.48, 0.72, progress);
  const defaultHighlightAge = progress > 0.42 ? "30--38" : null;

  const [hoveredAge, setHoveredAge] = useState(null);
  const highlightAge = hoveredAge || defaultHighlightAge;

  return (
    <section ref={ref} className="story-section tall-240">
      <div className="sticky-pane">
        <div className="pyramid-shell">
          <div
            className="pyramid-top-copy"
            style={{
              opacity: lerp(0.7, 1, smoothstep(0.04, 0.18, progress)),
              transform: `translateY(${lerp(24, 0, progress)}px)`
            }}
          >
            <p className="kicker">Age and gender demographics of labor trafficking victims</p>
            <h2 className="chart-title">While labor trafficking patterns shift across age, they are far from evenly distributed.</h2>
            <p className="chart-subtitle">Left (men) and right (women) grouped by age. </p>
          </div>

          <div className="pyramid-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={window.PYRAMID_DATA}
                layout="vertical"
                margin={{ top: 10, right: 32, left: 8, bottom: 22 }}
                barCategoryGap={10}

              >
                <CartesianGrid stroke={COLORS.line} strokeDasharray="2 6" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[-25, 25]}
                  tickFormatter={(value) => `${Math.abs(value)}%`}
                  tick={{ fill: COLORS.muted, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  dataKey="ageBroad"
                  type="category"
                  tick={{ fill: COLORS.text, fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <ReferenceLine x={0} stroke={COLORS.accent} strokeWidth={1.2} />
                <Tooltip
                  shared={false}
                  cursor={{ fill: "rgba(191,133,180,0.08)" }}
                  content={<PyramidTooltip />}
                  isAnimationActive={false}
                />
                <Bar dataKey="Male" radius={[6, 0, 0, 6]} isAnimationActive={true} animationDuration={900}>
                  {window.PYRAMID_DATA.map((entry) => (
                      <Cell
                        key={`male-${entry.ageBroad}`}
                        fill={entry.ageBroad === highlightAge ? COLORS.accent : "#cfc3cf"}
                        onMouseEnter={() => setHoveredAge(entry.ageBroad)}
                        onMouseLeave={() => setHoveredAge(null)}
                        style={{ cursor: "pointer" }}
                      />
                  ))}
                </Bar>
                <Bar dataKey="Female" radius={[0, 6, 6, 0]} isAnimationActive={true} animationDuration={900}>
                {window.PYRAMID_DATA.map((entry) => (
                  <Cell
                    key={`female-${entry.ageBroad}`}
                    fill={entry.ageBroad === highlightAge ? COLORS.accent2 : "#d9bfd4"}
                    onMouseEnter={() => setHoveredAge(entry.ageBroad)}
                    onMouseLeave={() => setHoveredAge(null)}
                    style={{ cursor: "pointer" }}
                  />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            className="pyramid-note"
            style={{
              opacity: showNote,
              transform: `translateY(${lerp(24, 0, showNote)}px)`
            }}
          >
            <div className="note-label">Note</div>
            <p className="note-text">
              Males ages 30–38 make up the single largest visible group here. In this dataset, labor trafficking appears especially concentrated within prime working years rather than at the youngest or oldest ages.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FrameReveal({ progress }) {
  const frames = window.FRAME_DATA;
  const totalTransitions = frames.length - 1.25;
  const scaled = clamp(progress) * totalTransitions;
  const baseIndex = Math.floor(scaled);
  const reveal = scaled - baseIndex;

  return (
    <div className="frame-visual">
      {frames.map((frame, i) => {
        let clip = "inset(0 100% 0 0)";
        let opacity = 0;

        if (i < baseIndex) {
          clip = "inset(0 0 0 0)";
          opacity = 1;
        } else if (i === baseIndex) {
          clip = "inset(0 0 0 0)";
          opacity = 1;
        } else if (i === baseIndex + 1) {
          const hiddenRight = (1 - reveal) * 100;
          clip = `inset(0 ${hiddenRight}% 0 0)`;
          opacity = 1;
        }

        return (
          <img
            key={frame.src}
            className="frame-image"
            src={frame.src}
            alt={frame.title}
            style={{
              opacity,
              clipPath: clip,
              WebkitClipPath: clip
            }}
          />
        );
      })}
    </div>
  );
}

function FrameDescriptions({ progress }) {
  const frames = window.FRAME_DATA;
  return (
    <div className="frame-copy-wrap">
      {frames.map((frame, i) => {
        const center = i / Math.max(1, frames.length - 1) + 0.08;
        const rawOpacity = 1 - clamp(Math.abs(progress - center) / 0.10);
        const opacity = rawOpacity < 0.08 ? 0 : rawOpacity;
        return (
          <div
            key={frame.title}
            className="frame-copy-card"
            style={{
              opacity,
              transform: `translateY(${(1 - opacity) * 18}px)`
            }}
          >
            
            <h3 className="frame-headline">{frame.title}</h3>
            <p className="frame-body">{frame.description}</p>
          </div>
        );
      })}
    </div>
  );
}

function FramesSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);
  return (
    <section ref={ref} className="story-section tall-320">
      <div className="sticky-pane">
        <div className="frame-layout">
          <FrameReveal progress={progress} />
          <FrameDescriptions progress={progress} />
        </div>
      </div>
    </section>
  );
}

function MapSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);
  const [mode, setMode] = useState("citizenship_non_domestic");

  useEffect(() => {
    const element = document.getElementById("map-chart");
    if (!element) return;

    const data = window.MAP_DATA;
    const z = data.map((d) => d.percent);
    const locations = data.map((d) => d.iso3);
    const text = data.map((d) => d.country);

    const trace = {
      type: "choropleth",
      locationmode: "ISO-3",
      locations,
      z,
      text,
      colorscale: [
        [0, "#ead8e8"],
        [0.45, "#c58db7"],
        [0.72, "#8d4a8a"],
        [1, "#4c1c4f"]
      ],
      zmin: 0,
      zmax: 100,
      marker: { line: { color: "#ffffff", width: 0.6 } },
      colorbar: {
        title: { text: "% labor trafficking" },
        ticksuffix: "%",
        outlinewidth: 0,
        bgcolor: "#ffffff",
        tickfont: { color: COLORS.muted },
        titlefont: { color: COLORS.text }
      },
      hovertemplate:
        "<b>%{text}</b><br>" +
        "% labor trafficking: %{z:.0f}%<br>" +
        "Non-domestic labor victims: %{customdata[0]:,}<br>" +
        "All non-domestic trafficking victims: %{customdata[1]:,}<extra></extra>",
      customdata: data.map((d) => [d.laborVictims, d.totalVictims])
    };

    const layout = {
      paper_bgcolor: "#ffffff",
      plot_bgcolor: "#ffffff",
      margin: { t: 0, r: 0, b: 0, l: 0 },
      dragmode: false,
      geo: {
        projection: { type: "natural earth" },
        showframe: false,
        showcoastlines: false,
        showcountries: true,
        countrycolor: "#ffffff",
        bgcolor: "#ffffff",
        showland: true,
        landcolor: "#e6e9eb",
        lakecolor: "#ffffff",
        showlakes: false,
        showocean: true,
        oceancolor: "#ffffff"
      }
    };

    const config = {
      responsive: true,
      displayModeBar: false,
      scrollZoom: false
    };

    Plotly.react(element, [trace], layout, config);
  }, [mode, progress]);

  const copyOpacity = lerp(0.7, 1, smoothstep(0.05, 0.24, progress));

  return (
    <section ref={ref} className="story-section tall-220">
      <div className="sticky-pane">
        <div className="map-shell">
          <div
            className="map-copy"
            style={{
              opacity: copyOpacity,
              transform: `translateY(${lerp(22, 0, progress)}px)`
            }}
          >
            <p className="kicker">Across borders</p>
            <h2 className="chart-title">Where are non-domestic labor trafficking victims coming from?</h2>
            <p className="chart-subtitle">
              Non-Domestic Victims: % amount of a country's citizens who have experience human trafficking that were explicilty exloited for labor abroad.
            </p>
          </div>

          <div className="metric-row">
            <button className="metric-button active" onClick={() => setMode("citizenship_non_domestic")}>
              Victim citizenship
            </button>
            <button className="metric-button" disabled>
              Domestic exploitation (add later)
            </button>
          </div>

          <div className="map-wrap">
            <div id="map-chart" />
          </div>

          <div className="footer-tag">
            <span className="legend-pill"><span className="legend-dot" /> Light gray countries indicate no mapped value in the current dataset.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClosingSection() {
  const ref = useRef(null);
  const progress = useSectionProgress(ref);
  return (
    <section ref={ref} className="story-section tall-200">
      <div className="sticky-pane">
        <div className="center-stage">
          <FadeCard
            opacity={bandOpacity(progress, 0.06, 0.86)}
            y={lerp(24, 0, progress)}
            style={{ left: "50%", top: "30%", translate: "-50% 0", textAlign: "center", maxWidth: "780px" }}
          >
            <p className="display-lg">But, what about labor trafficking and country borders?</p>
            <p className="body-lg" style={{ marginTop: "1rem" }}>
              Some country relationships may surprise you. Two primarily stand out: Indonesia and the United States.
            </p>
            <p className="body-md" style={{ marginTop: "1.25rem" }}>
              To be continued: Will dive into the odd relationships of Indonesia (non-domestic and domestic trafficking) + the uncanny proportion of Mexican citizens who are trafficked for labor in the US..
            </p>
          </FadeCard>
        </div>
      </div>
    </section>
  );
}

function App() {
  return (
    <div className="story-shell">
      <IntroSection />
      <GenderSection />
      <PyramidSection />
      <FramesSection />
      <MapSection />
      <ClosingSection />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
