let currentQuizState = null;
let dashboardDevices = [];
let activityLog = [];
let userProgress;

const LESSONS = [
    { id: 1, title: "What is MagicBlock? Real-Time On-Chain Engine" },
    { id: 2, title: "Ephemeral Rollups: Sessions, Latency, Finality" },
    { id: 3, title: "Real-Time Runtime: Deterministic Ticks & State" },
    { id: 4, title: "Delegation & Session Authority" },
    { id: 5, title: "Composability with Solana Programs" },
    { id: 6, title: "Build: Real-Time Arena + L1 Scoreboard" }
];

const LESSON_CONTENT = {
    1: `
        <h4>Overview</h4>
        <p><strong>MagicBlock</strong> is a real-time engine for onchain games and applications on <strong>Solana</strong>. It hosts gameplay in an <em>ephemeral rollup</em>, preserves onchain guarantees, and delivers silky-smooth UX.</p>

        <h4>Why it Matters</h4>
        <ul>
            <li><strong>Sub-second latency:</strong> the loop feels console-grade, not blocktime-bound.</li>
            <li><strong>Zero player fees:</strong> interactions inside the rollup are free for users; only the commit costs L1 fees.</li>
            <li><strong>Full composability:</strong> committed state plugs into Solana tokens, NFTs, PDAs, governance, and marketplaces.</li>
        </ul>

        <h4>Architecture Flow</h4>
        <ol>
            <li><strong>Player joins</strong> → authenticates wallet and delegates session authority.</li>
            <li><strong>Runtime ticks</strong> → deterministic loop processes inputs, physics, AI.</li>
            <li><strong>Snapshot + commit</strong> → final state is hashed and written to Solana L1.</li>
        </ol>

        <h4>Key Metrics to Watch</h4>
        <ul>
            <li><strong>Tick rate:</strong> keep between 10–100 Hz for real-time feel.</li>
            <li><strong>Commit size:</strong> target &lt;12 KB per session for low fees.</li>
            <li><strong>End-to-end latency:</strong> under 250 ms keeps gameplay responsive.</li>
        </ul>

        <h4>Real-World Example</h4>
        <p>A PvP arena runs 60 ticks/sec in MagicBlock, tracks damage + score locally, then commits the final leaderboard hash to Solana so tournaments and prize pools can trust results.</p>

        <h4>Quick Build Checklist</h4>
        <ul>
            <li>Map state that must be onchain vs. state safe to keep ephemeral.</li>
            <li>Define session duration and commit triggers.</li>
            <li>Instrument the client to surface commit IDs for player audits.</li>
        </ul>
    `,
    2: `
        <h4>Ephemeral Rollups in Depth</h4>
        <p>Sessions run in a temporary rollup that batches player actions, executes deterministically, and streams updates with <strong>sub-second latency</strong>. Think "LAN party speed, blockchain trust."</p>

        <h4>Latency & Networking</h4>
        <ul>
            <li><strong>Client ↔ Rollup:</strong> WebSockets or QUIC keep round trips &lt;80 ms.</li>
            <li><strong>Rollup ↔ Solana:</strong> Commits happen asynchronously; players keep playing.</li>
            <li><strong>Failure Domain:</strong> If a replica drops, deterministic replay spins up another node mid-session.</li>
        </ul>

        <h4>Finality Timeline</h4>
        <ol>
            <li><strong>Checkpoints:</strong> capture intermediate hashes for fraud proofs.</li>
            <li><strong>Snapshot:</strong> compress final inventory, scores, match stats.</li>
            <li><strong>Commit:</strong> write snapshot hash + metadata to Solana L1.</li>
            <li><strong>Verification:</strong> anyone can replay the session using the inputs + hash.</li>
        </ol>

        <h4>Fee Model</h4>
        <p>Players pay <strong>zero** L1 fees during play**; the operator handles a single commit transaction per session. Budget by multiplying average commit size × Solana priority fee at deployment time.</p>

        <h4>Design Levers</h4>
        <ul>
            <li><strong>Commit cadence:</strong> end of match, level checkpoint, loot claim, or manual player request.</li>
            <li><strong>Retry policy:</strong> if commit fails, re-submit with same snapshot hash for idempotence.</li>
            <li><strong>Data retention:</strong> keep rollup logs for \(24\)–\(48\) hours so disputes can be replayed.</li>
        </ul>
    `,
    3: `
        <h4>Deterministic Runtime Mechanics</h4>
        <p>MagicBlock's runtime executes a fixed-step loop: <strong>Input → Tick → State Update → Broadcast</strong>. Determinism guarantees that identical inputs always yield identical outputs.</p>

        <h4>State Pipeline</h4>
        <ul>
            <li><strong>Inputs:</strong> player moves, IoT events, oracle feeds. Normalize timestamps before processing.</li>
            <li><strong>Tick:</strong> compute physics, resolve conflicts, apply deterministic RNG seeded from last commit hash.</li>
            <li><strong>State Store:</strong> maintain authoritative world state + audit log.</li>
            <li><strong>Snapshot:</strong> prune to the fields that matter on L1 (scores, ownership, rewards).</li>
        </ul>

        <h4>Why Determinism Matters</h4>
        <ol>
            <li><strong>Fair multiplayer:</strong> anti-cheat because clients can replay ticks.</li>
            <li><strong>Auditability:</strong> referees rebuild the match from inputs to confirm the commit hash.</li>
            <li><strong>Scalability:</strong> deterministic replicas let you add nodes without divergence.</li>
        </ol>

        <h4>Instrumentation & Observability</h4>
        <ul>
            <li><strong>Tick profiler:</strong> log per-tick duration to catch spikes.</li>
            <li><strong>Input checksum:</strong> hash inputs per frame to detect tampering.</li>
            <li><strong>State diff viewer:</strong> compare pre-commit vs. committed state for QA.</li>
        </ul>

        <h4>Debug Workflow</h4>
        <p>Store a rolling buffer of inputs, seed, and metadata. When a bug appears, replay ticks locally, capture divergence frame, patch, and re-run tests. Determinism keeps bug hunts civilized.</p>
    `,
    4: `
        <h4>Delegation & Session Authority</h4>
        <p>Delegation is a scoped permission grant letting the rollup act on behalf of a player for the lifetime of a session. It’s like signing a check with a capped amount and expiration timer.</p>

        <h4>Delegation Flow</h4>
        <ol>
            <li><strong>Request:</strong> client prompts wallet to sign a delegation payload (session ID, expiry, capabilities).</li>
            <li><strong>Validation:</strong> rollup verifies signature and stores capabilities (move, craft, join team, etc.).</li>
            <li><strong>Usage:</strong> runtime processes player actions without further wallet popups.</li>
            <li><strong>Revocation:</strong> auto-expire on commit, logout, or explicit revoke transaction.</li>
        </ol>

        <h4>Trust & Safety Guardrails</h4>
        <ul>
            <li><strong>Scope:</strong> limit operations (e.g., "can affect only this session’s inventory").</li>
            <li><strong>Quotas:</strong> cap spending, crafting, or resource moves per session.</li>
            <li><strong>Transparency:</strong> show active delegations in UI with countdown timer.</li>
            <li><strong>Fast exit:</strong> allow players to trigger commit or revoke instantly if something looks off.</li>
        </ul>

        <h4>Security Checklist</h4>
        <ul>
            <li>Use <strong>nonce + session ID</strong> to prevent replay attacks.</li>
            <li>Log every delegated action with timestamp for dispute resolution.</li>
            <li>Mirror delegate payloads to L1 on commit so players can audit exactly what they approved.</li>
        </ul>

        <h4>UX Tips</h4>
        <p>Explain delegation in plain language, surface "Session Active" badges, and notify players when a session is about to expire so they can renew or conclude gracefully.</p>
    `,
    5: `
        <h4>Composability with Solana Programs</h4>
        <p>Once the rollup commits, the result becomes first-class Solana state. That unlocks tokens, NFTs, governance, DeFi, and more—all triggered from your real-time experience.</p>

        <h4>Common Integration Patterns</h4>
        <ul>
            <li><strong>Scoreboards:</strong> write match stats to a PDA so any dApp can read rankings.</li>
            <li><strong>Rewards:</strong> mint NFTs, distribute SPL tokens, or issue badges post-commit.</li>
            <li><strong>Economy Hooks:</strong> settle wagers, open loot boxes, or craft items using onchain recipes.</li>
            <li><strong>Cross-App Bridges:</strong> send committed state to partner protocols (DEX rewards, DAO votes, etc.).</li>
        </ul>

        <h4>Example: L1 Scoreboard Update</h4>
        <ol>
            <li><strong>Snapshot:</strong> final scoreboard JSON → hash.</li>
            <li><strong>Commit Tx:</strong> write scoreboard hash + metadata to PDA.</li>
            <li><strong>Program Invocation:</strong> call a Solana program that updates leaderboards and emits events.</li>
            <li><strong>Verification:</strong> frontends fetch PDA, show rank with commit signature.</li>
        </ol>

        <h4>Best Practices</h4>
        <ul>
            <li>Keep commit payloads compact (hash + minimal metadata) and store rich data offchain/IPFS if needed.</li>
            <li>Design PDAs with predictable seeds so other programs can derive them easily.</li>
            <li>Emit structured events so explorers and analytics tools can track match history.</li>
        </ul>

        <h4>Integration Checklist</h4>
        <ul>
            <li>Define which Solana programs the session will touch (tokens, NFTs, governance).</li>
            <li>Test commit transactions on devnet with simulated load.</li>
            <li>Document commit schemas so ecosystem partners can consume them.</li>
        </ul>
    `,
    6: `
        <h4>Build: Dashboard + Real-Time Monitoring</h4>
        <p>This lesson ties it all together inside the MagicBlocks.io dashboard simulator. You’ll spin up virtual devices, stream telemetry, and wire the data into onchain commits.</p>

        <h4>Phase 1 — Device Simulation</h4>
        <ul>
            <li>Add virtual MagicBlock devices (Magicbit/MagicKey profiles).</li>
            <li>Simulate sensors (temperature, humidity, motion) with realistic ranges.</li>
            <li>Track connection status, last heartbeat, and firmware versions.</li>
        </ul>

        <h4>Phase 2 — Runtime Monitoring</h4>
        <ul>
            <li><strong>Activity log:</strong> capture device joins, sensor pushes, commits.</li>
            <li><strong>Metrics tiles:</strong> number of devices, total sensors, data points streamed.</li>
            <li><strong>Alerts:</strong> highlight devices that stop sending data for \(>60\) seconds.</li>
        </ul>

        <h4>Phase 3 — Onchain Handoff</h4>
        <ol>
            <li>Aggregate key stats (e.g., total captures, anomalies).</li>
            <li>Create a session snapshot that references device IDs + payload hashes.</li>
            <li>Commit summary to Solana so other apps can trust the telemetry (audits, maintenance payouts, etc.).</li>
        </ol>

        <h4>Design Tips</h4>
        <ul>
            <li>Keep hot loops (sensor polling, filtering) on-device; only ship distilled insights to the rollup.</li>
            <li>Commit <strong>essential</strong> state to L1—such as anomaly reports or certification proofs—so fees stay low.</li>
            <li>Use deterministic rules for alerts so two replicas never disagree about whether to escalate.</li>
        </ul>

        <h4>Certification Goal</h4>
        <p>To earn the MagicBlock Academy certificate, pass all six lesson quizzes. The dashboard scenario ensures you can simulate devices, observe real-time data, and reason about when to commit results onchain.</p>
    `
};

const QUIZZES = {
    1: [
        { q: "MagicBlock primarily enables:", options: ["Real-time gameplay with onchain finality", "Only batch transactions without real-time", "Purely offchain games with no commits", "Walletless experiences only"], answer: 0, hint: "Think sub-second interactions plus L1 settlement." },
        { q: "Ephemeral rollups in MagicBlock provide:", options: ["Zero-fee player interactions during sessions", "Permanent state without Solana commits", "Higher L1 gas fees for each click", "Only slower-than-onchain latency"], answer: 0, hint: "Inside the session, players aren't paying L1 per action." },
        { q: "Finalized results become composable when:", options: ["Committed to Solana L1", "Stored in local cache only", "Tweeted by an operator", "Sent via email"], answer: 0, hint: "Global finality happens on L1." },
        { q: "Determinism means:", options: ["Same inputs → same state transitions", "Random results per tick", "Only visual consistency", "Offchain-only persistence"], answer: 0, hint: "Fairness and verifiability rely on deterministic execution." },
        { q: "Which best describes MagicBlock?", options: ["A real-time engine for onchain apps/games on Solana", "A centralized game server", "A layer-two for Bitcoin", "A video streaming CDN"], answer: 0, hint: "It's purpose-built for Solana and real-time UX." }
    ],
    2: [
        { q: "Ephemeral rollups deliver:", options: ["Sub-second latency for interactions", "Only once-per-day updates", "No state at all", "Unlimited gas on L1"], answer: 0, hint: "Fast loops, smooth gameplay." },
        { q: "Finality is achieved by:", options: ["Committing session output to Solana L1", "Keeping all data in RAM forever", "Sharing screenshots", "Setting a flag in localStorage"], answer: 0, hint: "Commit to L1 for global state." },
        { q: "Fees for players during play:", options: ["Zero on L1 per click inside the session", "Massive per-click L1 fees", "Paid twice per tick", "Billed only in BTC"], answer: 0, hint: "Fees appear at commit, not each interaction." },
        { q: "A good commit moment is:", options: ["End of match or checkpoint", "Every mouse move", "Never commit", "Randomly every second"], answer: 0, hint: "Choose meaningful finality points." },
        { q: "Ephemeral means:", options: ["Session-local runtime that later commits", "Always-onchain ticks", "Perma-store everything offchain", "Immutable RAM only"], answer: 0, hint: "It's a temporary host for real-time state." }
    ],
    3: [
        { q: "The runtime executes updates via:", options: ["Deterministic ticks/steps", "Random delays", "Only cron jobs", "Manual CSV imports"], answer: 0, hint: "Game loops, but deterministic." },
        { q: "Deterministic means:", options: ["Given same inputs, state is reproducible", "Results vary per machine", "Only visuals are deterministic", "Usernames are deterministic"], answer: 0, hint: "Reproducibility underpins fairness." },
        { q: "Snapshots help:", options: ["Compactly summarize final state to commit", "Increase latency", "Bypass determinism", "Only for logging"], answer: 0, hint: "Snapshot → commit payload." },
        { q: "Observability includes:", options: ["Events/logs for verification", "Hidden black-box only", "No metrics", "Screenshots only"], answer: 0, hint: "You can inspect sessions." },
        { q: "Multiplayer fairness relies on:", options: ["Deterministic execution and verified commits", "Random physics", "Client-side cheats", "Lag spikes"], answer: 0, hint: "Predictable, verifiable." }
    ],
    4: [
        { q: "Delegation authorizes:", options: ["The rollup to process session actions", "Only wallets to send emails", "Twitter to post commits", "Browsers to mint tokens"], answer: 0, hint: "Session-scoped authority." },
        { q: "Delegation scope should be:", options: ["Session-bounded", "Unlimited forever", "Per-user global", "None"], answer: 0, hint: "Keep it tight and safe." },
        { q: "Users can exit by:", options: ["Ending session or committing", "Clearing cookies only", "Restarting PC", "Changing wallpaper"], answer: 0, hint: "Session lifecycle control." },
        { q: "Safety improves via:", options: ["Determinism + inspectable commits", "No logs", "Random seeds only", "Opaque black-box"], answer: 0, hint: "Verifiability matters." },
        { q: "Delegation enables:", options: ["Instant gameplay with onchain settlement later", "Higher L1 fees per click", "No gameplay", "Only batch emails"], answer: 0, hint: "Real-time first, commit when needed." }
    ],
    5: [
        { q: "Committed state can interact with:", options: ["Solana programs (tokens, NFTs, PDAs)", "Only local files", "Excel macros", "Email servers"], answer: 0, hint: "Composability is the superpower." },
        { q: "Scoreboards are stored:", options: ["On Solana after commit", "Only in RAM", "In screenshots", "In browser cache"], answer: 0, hint: "Global visibility via L1." },
        { q: "Rewards are best distributed:", options: ["After commit finalizes outcome", "On every mouse move", "Only when offline", "Never"], answer: 0, hint: "Tie rewards to final state." },
        { q: "PDAs provide:", options: ["Program-derived addresses for structured onchain data", "Password storage", "Video streaming", "DNS records"], answer: 0, hint: "Solana data structures." },
        { q: "Composability helps you:", options: ["Plug into existing onchain ecosystems", "Avoid all programs", "Only offchain integrations", "Single-player modes only"], answer: 0, hint: "Reuse and build on what's there." }
    ],
    6: [
        { q: "In the dashboard, adding devices:", options: ["Adds virtual MagicBlock IoT devices", "Commits immediately to L1", "Deletes all data", "Emails the operator"], answer: 0, hint: "Real-time local simulation first." },
        { q: "Sensor data simulation:", options: ["Generates realistic IoT readings", "Only deletes devices", "Your OS theme", "Font rendering"], answer: 0, hint: "Test with mock data." },
        { q: "Activity logging:", options: ["Tracks all dashboard events", "Send every tick to L1", "Never happens", "Replace your wallet"], answer: 0, hint: "Observability is key." },
        { q: "A good IoT pattern:", options: ["Collect locally, commit key metrics to L1", "Put everything on L1", "No rollup at all", "Only offchain forever"], answer: 0, hint: "Optimize UX + cost." },
        { q: "Certification requires:", options: ["Passing all 6 lesson quizzes", "Just visiting the homepage", "Clicking the logo", "Resetting the dashboard"], answer: 0, hint: "Study, then pass quizzes." }
    ]
};

const FLASHCARDS = [
    // MagicBlock Core
    { term: "MagicBlock", definition: "A real-time engine for onchain games and applications on Solana. It enables sub-second latency gameplay with onchain finality, zero transaction fees for players during sessions, and full composability with Solana programs." },
    { term: "Ephemeral Rollup", definition: "A temporary session environment that runs deterministic gameplay with instant feedback. Finalized state is committed to Solana L1 for global finality and interoperability." },
    { term: "Delegation", definition: "Session-scoped authority that allows the ephemeral rollup to process player actions and advance game state deterministically without requiring per-action L1 authorization." },
    { term: "Commit", definition: "The moment when finalized session results are written to Solana L1, achieving global finality and enabling composability with onchain programs, tokens, and NFTs." },
    { term: "Deterministic Tick", definition: "A predictable update step in the game loop where given the same inputs, state transitions are reproducible across all replicas, ensuring fairness and verifiability in multiplayer sessions." },
    { term: "Composability", definition: "The ability for committed game state to interact with Solana programs (token transfers, NFT mints, PDA writes, leaderboards), making the real-time app fully interoperable with the Solana ecosystem." },
    { term: "Snapshot", definition: "A compact summary of a session's final outcome used to commit to L1. Contains player results, inventory changes, scores, and other state relevant for onchain settlement." },
    { term: "Operator", definition: "Infrastructure role responsible for running ephemeral rollup sessions, collecting actions, advancing state, and handling commit costs to Solana L1." },
    { term: "Session Authority", definition: "Cryptographic keys and permissions scoped to a specific gaming session. Players delegate authority to the rollup temporarily; authority expires with session end or commit." },
    { term: "Real-Time Runtime", definition: "MagicBlock's deterministic execution engine that runs game loops with sub-second tick rates, processing player inputs and updating world state in sync across all session participants." },
    
    // IoT & MagicBlocks.io
    { term: "MagicBlocks.io", definition: "An easy-to-use IoT platform supporting ESP32-based development boards with Node-RED visual programming, pre-built blocks, drag-and-drop configuration, cloud-based data storage, and remote access capabilities." },
    { term: "Magicbit", definition: "An ESP32-based development board featuring in-built battery charger, WiFi & Bluetooth connectivity, integrated sensors/actuators, OLED display, and plug-and-play accessory support for IoT prototyping." },
    { term: "MagicKey", definition: "A breadboard-compatible ESP32 development board with onboard LED, push button, LDR, and RGB NeoPixel. Compatible with all Magicbit software for quick IoT experimentation." },
    { term: "Node-RED", definition: "A visual programming tool for IoT that allows drag-and-drop connection of different devices and services without complex coding. Provides a block-based interface for IoT workflows." },
    { term: "IoT Platform", definition: "A software or cloud-based system providing infrastructure and tools for managing, connecting, and controlling IoT devices. Includes device management, analytics, data storage, and remote access." },
    { term: "IoT Device", definition: "Physical objects embedded with sensors, software, and connectivity (WiFi, Bluetooth, cellular) that collect, process, and exchange data with cloud systems or other devices." },
    { term: "Cloud Component (IoT)", definition: "Remote servers in an IoT system where device data is stored, processed, and analyzed. In MagicBlocks, the cloud platform handles data aggregation and visualization." },
    { term: "Connectivity (IoT)", definition: "Communication methods enabling IoT devices to exchange data with cloud and other devices. Common types: WiFi, Bluetooth, cellular (4G/5G), LoRa, and Zigbee." },
    { term: "Sensor", definition: "A device that detects physical phenomena (temperature, humidity, motion, light) and converts measurements into digital signals for processing and analysis." },
    { term: "Actuator", definition: "A device that receives digital commands and performs physical actions (motor control, relay switching, LED lighting) in response to IoT system instructions." },
    { term: "MQTT", definition: "Message Queuing Telemetry Transport—a lightweight publish-subscribe protocol optimized for IoT devices with limited bandwidth and power constraints." },
    { term: "CoAP", definition: "Constrained Application Protocol—a lightweight IoT communication protocol designed for devices with limited processing power and battery life, alternative to HTTP." },
    { term: "Device ID", definition: "A unique identifier assigned to each IoT device on a platform. Used in MagicBlocks to specify which device a block interacts with in workflows." },
    { term: "Dashboard (IoT)", definition: "Web-based visual interface for monitoring and controlling IoT devices and data in real time. MagicBlocks allows creation of custom dashboards without coding." },
    { term: "Telemetry", definition: "Automated collection and transmission of data from remote IoT devices for monitoring, analysis, and control. Example: sending temperature readings every 5 seconds." },
    { term: "M2M (Machine-to-Machine)", definition: "Automated communication between IoT devices without human intervention. Enables device-to-device data exchange and control in intelligent systems." },
    { term: "Digital Twin", definition: "A virtual representation of a physical IoT device or system maintained with real-time data, used for simulation, testing, and predictive analysis." },
    { term: "Predictive Maintenance", definition: "Using IoT data and analytics to forecast equipment failures before they occur, enabling proactive maintenance and reducing downtime." },
    { term: "Asset Tracking", definition: "IoT application monitoring location and condition of physical assets (vehicles, inventory, equipment) in real time for fleet management and logistics." },
    { term: "Smart Home", definition: "Residential IoT ecosystem integrating connected devices (thermostats, lights, security cameras, appliances) for automation, control, and energy efficiency." },
    { term: "Smart City", definition: "Urban-scale application of IoT and digital technologies to improve services including transportation, energy distribution, public safety, and environmental monitoring." },
    { term: "LPWAN", definition: "Low-Power Wide-Area Network—a class of IoT technologies (LoRa, NB-IoT, Sigfox) designed for long-range communication with minimal power consumption." },
    { term: "5G", definition: "Fifth-generation mobile networking technology providing faster speeds, lower latency, and greater bandwidth for real-time IoT applications and massive device connectivity." },
    { term: "Payload", definition: "The actual data sent in a message or network packet. In IoT, payload contains sensor readings, commands, or status updates exchanged between devices." },
    { term: "Node (IoT Context)", definition: "A discrete block or component in IoT workflows that performs a specific function (input, processing, output). Nodes are connected via wires in visual programming tools." },
    { term: "Pin (Microcontroller)", definition: "A physical connector on a development board (like Magicbit) where sensors or actuators are connected. Pins are configured as digital in/out or analog input." },
    { term: "Interrupt", definition: "A signal-based trigger in IoT devices that responds immediately to pin state changes rather than polling, reducing power consumption and latency." },
    { term: "Poll", definition: "A periodic method of checking IoT device pin status by repeatedly querying the input state at set intervals. Less efficient than interrupt-driven approaches." },
];
const LIBRARY_ENTRIES = [
    { 
        title: "MagicBlock Architecture Overview", 
        content: "MagicBlock is a real-time engine for onchain games on Solana. Players interact in an ephemeral rollup with deterministic ticks (sub-second). The engine collects player inputs, updates state, and periodically commits finalized outcomes to Solana L1. This achieves: (1) instant gameplay feedback, (2) zero L1 fees per action for players, (3) composability with Solana programs for rewards/leaderboards, (4) cryptographic guarantees via verified commits." 
    },
    { 
        title: "Session Lifecycle in MagicBlock", 
        content: "A typical session flows: (1) Start: Player initiates session. (2) Delegate: Player delegates session authority to the ephemeral rollup. (3) Interact: Real-time gameplay with instant state updates. (4) Snapshot: Engine captures final outcome. (5) Commit: Snapshot is written to Solana L1 for finality. (6) End: Session closes, authority expires. Only the commit step incurs L1 fees, not each interaction." 
    },
    { 
        title: "Deterministic Execution & Fairness", 
        content: "MagicBlock's runtime executes the game loop deterministically: given identical inputs, state always transitions the same way. This ensures: (1) fairness in multiplayer matches (no hidden RNG), (2) verifiable outcomes on L1, (3) reproducible testing and debugging. Determinism is achieved via fixed tick rates, no floating-point drift, and pseudorandom seeding from committed L1 state." 
    },
    { 
        title: "Composability with Solana Programs", 
        content: "Committed session state can trigger Solana program interactions: (1) Token Transfers: reward winners with SPL tokens. (2) NFT Mints: award achievement NFTs. (3) PDA Writes: update leaderboards, player profiles, inventory on L1. (4) Cross-program Calls: integrate with marketplaces, governance, liquidity pools. This makes real-time gaming fully interoperable with the Solana ecosystem." 
    },
    { 
        title: "Real-Time Latency & Performance", 
        content: "MagicBlock achieves sub-second latency by: (1) Local Execution: gameplay runs on the ephemeral rollup, not L1. (2) Optimized Ticks: deterministic updates happen at 10-100 Hz, not per-block (6s) L1. (3) Batched Commits: multiple player actions are aggregated into single L1 transaction. (4) Async Messaging: state updates sent to clients instantly, commits deferred. Players experience silky-smooth interaction with millisecond feedback." 
    },
    { 
        title: "Delegation & Session Authority", 
        content: "Delegation authorizes the ephemeral rollup to advance state without per-action L1 approval. Key properties: (1) Scoped: authority is bound to one session. (2) Expiring: authority ends when session concludes or player exits. (3) Safe: determinism + verifiable commits prevent cheating. (4) User-Controlled: players can withdraw or commit at any time. Delegation is analogous to signing a check—players authorize a batch of actions up front." 
    },
    { 
        title: "MagicBlocks.io IoT Platform Overview", 
        content: "MagicBlocks.io is a cloud-based IoT platform supporting ESP32 microcontrollers (Magicbit, MagicKey boards). It provides: (1) Node-RED: visual drag-and-drop block interface for workflows. (2) Device Management: register, configure, and monitor devices remotely. (3) Sensor Integration: connect temperature, humidity, motion, light, and custom sensors. (4) Cloud Storage: data aggregation and historical analysis. (5) Web Dashboards: real-time visualization and control without coding. (6) WiFi/Bluetooth Connectivity: secure device-to-cloud communication." 
    },
    { 
        title: "Node-RED & Block-Based Programming", 
        content: "Node-RED is MagicBlocks.io's visual programming language. Key concepts: (1) Nodes: discrete blocks representing input (sensors), logic (functions), output (actuators), or integration (HTTP, cloud). (2) Wires: connections between node ports that carry data flow. (3) Payloads: data objects (strings, numbers, JSON) passed through wires. (4) Triggers: inject nodes or external events that start workflows. (5) Debug: inspect data flowing through nodes. Drag nodes from palettes, wire them logically, and configure properties—no coding required." 
    },
    { 
        title: "Magicbit Development Board Specs", 
        content: "Magicbit is an ESP32-based IoT development board with: (1) Processor: Dual-core ESP32 (240 MHz). (2) Connectivity: WiFi 802.11b/g/n + Bluetooth 4.2. (3) Battery: Integrated LiPo charger and battery support. (4) Sensors: Built-in accelerometer, temperature, humidity sensors. (5) Actuators: LED, buzzer, relay outputs. (6) Display: 0.96\" OLED screen. (7) Expansion: Plug-and-play connectors for external sensors/modules. (8) Power: USB or battery powered, supports deep sleep modes." 
    },
    { 
        title: "IoT Device Management & Configuration", 
        content: "Effective IoT device management includes: (1) Device Registration: assign unique Device IDs on the platform. (2) Pin Configuration: specify which board pins connect to sensors/actuators. (3) Remote Updates: push firmware or configuration changes OTA (Over-The-Air). (4) Monitoring: track device status (online/offline, battery level, last heartbeat). (5) Security: TLS/SSL encryption for cloud communication. (6) Scaling: manage thousands of devices with automated provisioning and lifecycle policies." 
    },
    { 
        title: "Sensor Data Collection & Processing", 
        content: "IoT sensor workflows: (1) Reading: acquire analog or digital input from a pin. (2) Filtering: remove noise via moving averages or threshold logic. (3) Conversion: translate raw ADC values to physical units (°C, %, ppm). (4) Aggregation: combine multiple sensor readings. (5) Transmission: send to cloud via MQTT or HTTP. (6) Storage: persist data for historical analysis and trends. (7) Visualization: display on dashboards or trigger alerts based on thresholds." 
    },
    { 
        title: "MQTT Protocol for IoT", 
        content: "MQTT (Message Queuing Telemetry Transport) is the standard lightweight protocol for IoT: (1) Pub-Sub Model: devices publish messages to topics; subscribers receive them asynchronously. (2) QoS Levels: 0 (best effort), 1 (at least once), 2 (exactly once) delivery guarantees. (3) Efficiency: minimal overhead, ideal for low-bandwidth networks and battery-powered devices. (4) Scalability: brokers handle thousands of concurrent connections. (5) Security: supports TLS encryption and username/password authentication. MagicBlocks.io uses MQTT for device-to-cloud communication." 
    },
    { 
        title: "Building Real-Time IoT Dashboards", 
        content: "MagicBlocks.io dashboards enable real-time monitoring without coding: (1) Widgets: gauges, graphs, buttons, text displays for visualizing device data. (2) Drag-and-Drop Layout: arrange widgets on a canvas. (3) Data Binding: connect widgets to Node-RED nodes or device sensors. (4) Interactivity: buttons trigger actions, sliders send commands to devices. (5) Mobile-Responsive: access dashboards on phones, tablets, PCs. (6) Alerts: visual or audio notifications when sensor data exceeds thresholds. Use dashboards to monitor smart homes, industrial equipment, or environmental sensors in real time." 
    },
    { 
        title: "Digital Twins & Simulation in IoT", 
        content: "A Digital Twin is a virtual replica of a physical IoT system maintained with real-time data: (1) Real-Time Mirroring: sensor data continuously updates the digital model. (2) Simulation: test scenarios or predict failures without affecting physical hardware. (3) Analytics: analyze twin data for insights (predictive maintenance, optimization). (4) Debugging: replay historical scenarios to understand behavior. Example: a digital twin of a smart building can simulate HVAC failures before they occur in reality." 
    },
    { 
        title: "Power Management & Battery Life in IoT", 
        content: "Extending battery life in IoT devices: (1) Sleep Modes: ESP32 supports light sleep, deep sleep (wake on timer or interrupt). (2) Duty Cycling: periodically wake, collect data, transmit, then sleep. (3) Sensor Selection: low-power sensors consume microamps in idle. (4) Communication: use short bursts; WiFi uses more power than BLE. (5) Polling vs. Interrupt: interrupt-driven (wake on pin change) beats continuous polling. (6) Firmware Optimization: minimize CPU time, avoid busy loops. Magicbit can run weeks on a single battery charge with optimized firmware." 
    },
    { 
        title: "Onchain Settlement & Solana Integration", 
        content: "When MagicBlock sessions commit to Solana: (1) State Hash: session outcome is hashed and recorded onchain. (2) Verifiable Commit: hash ties the committed state to the Solana block, making it immutable. (3) Program Integration: committed state can trigger Solana program calls (SPL transfers, NFT mints). (4) Fees: only the commit transaction incurs L1 fees; players pay nothing per action. (5) Finality: once included in a Solana block, outcomes are globally final and composable with all Solana apps." 
    },
    { 
        title: "Designing Fair & Cheat-Resistant Games", 
        content: "MagicBlock ensures game fairness via: (1) Determinism: given same inputs, game always produces same output—no hidden randomness. (2) Verifiable Commits: players can audit final outcomes on L1. (3) Authority Scoping: players control when authority begins/ends. (4) Transparency: deterministic rules and inputs are public. (5) Reproducibility: any player can replay their session locally to verify fairness. (6) Randomness: pseudorandom sequences seeded from committed L1 data, not per-tick entropy." 
    },
    { 
        title: "IoT Security Best Practices", 
        content: "Securing IoT systems: (1) TLS/SSL: encrypt all device-to-cloud communication. (2) Authentication: use certificates or API keys for device identity. (3) Authorization: enforce role-based access control (RBAC). (4) Firmware Updates: validate and encrypt OTA updates. (5) Input Validation: sanitize all data from devices. (6) Rate Limiting: prevent brute-force and DDoS attacks. (7) Audit Logs: track all device activities. (8) Network Isolation: segment IoT devices from critical infrastructure." 
    },
];
function initializeProgress() {
    try {
        const saved = localStorage.getItem('magicblockProgress');
        if (saved) {
            const parsed = JSON.parse(saved);
            LESSONS.forEach(lesson => {
                if (!parsed.lessons[lesson.id]) {
                    parsed.lessons[lesson.id] = { completed: false, quizPassed: false, readProgress: 0 };
                }
            });
            return parsed;
        }
    } catch (e) {
        console.error("Error loading progress:", e);
    }
    return {
        streak: 0,
        lastLogin: null,
        lessons: Object.fromEntries(LESSONS.map(lesson => [lesson.id, { completed: false, quizPassed: false, readProgress: 0 }]))
    };
}

function saveProgress() {
    try {
        localStorage.setItem('magicblockProgress', JSON.stringify(userProgress));
        updateGlobalProgress();
    } catch (e) {
        console.error("Error saving progress:", e);
    }
}

userProgress = initializeProgress();

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    
    const target = document.getElementById(sectionId);
    if (target) target.classList.remove('hidden');
    
    const navItem = document.querySelector(`[data-section="${sectionId}"]`);
    if (navItem) navItem.classList.add('active');
    
    if (sectionId === 'certificate') checkCertificateEligibility();
}

function updateStreak() {
    const today = new Date().toDateString();
    const last = userProgress.lastLogin;
    let streak = userProgress.streak || 0;

    if (last !== today) {
        if (last) {
            const yesterday = new Date(); 
            yesterday.setDate(yesterday.getDate() - 1);
            streak = (last === yesterday.toDateString()) ? streak + 1 : 1;
        } else { 
            streak = 1; 
        }
        userProgress.streak = streak;
        userProgress.lastLogin = today;
    }
    
    document.getElementById('current-streak').textContent = `${userProgress.streak} Days`;
    document.getElementById('current-streak-header').textContent = `${userProgress.streak} Days`;
    saveProgress();
}

function updateGlobalProgress() {
    const totalLessons = LESSONS.length;
    let passedLessons = 0;
    LESSONS.forEach(lesson => { 
        if (userProgress.lessons[lesson.id]?.quizPassed) passedLessons++; 
    });
    const percent = totalLessons ? Math.round((passedLessons / totalLessons) * 100) : 0;
    document.getElementById('overall-progress-bar').style.width = `${percent}%`;
    document.getElementById('progress-percent').textContent = `${percent}% Completed (${passedLessons}/${totalLessons} Lessons Passed)`;
    renderLessonsList();
}

function renderLessonsList() {
    const container = document.getElementById('lessons-list');
    if (!container) return;
    container.innerHTML = '';
    
    LESSONS.forEach((lesson, index) => {
        const status = userProgress.lessons[lesson.id] || { completed: false, quizPassed: false, readProgress: 0 };
        const isCompleted = status.quizPassed;
        const isLocked = index > 0 && !(userProgress.lessons[LESSONS[index - 1].id]?.quizPassed);
        
        const card = document.createElement('div');
        card.className = `lesson-card section-card ${isLocked ? 'locked' : ''} ${isCompleted ? 'completed' : ''}`;
        
        let statusText = 'Start Lesson'; 
        let icon = '<i class="fas fa-play"></i>';
        if (isLocked) { statusText = 'Locked'; icon = '<i class="fas fa-lock"></i>'; }
        else if (isCompleted) { statusText = 'Quiz Passed'; icon = '<i class="fas fa-check-circle"></i>'; }
        
        card.innerHTML = `
            <p>Lesson ${lesson.id}</p>
            <h3>${lesson.title}</h3>
            <div class="lesson-status">
                <span>${statusText}</span>
                ${icon}
            </div>`;
        
        if (!isLocked) card.addEventListener('click', () => openLesson(lesson.id));
        container.appendChild(card);
    });
}

function openLesson(id) {
    showSection('lesson-viewer');
    document.getElementById('lesson-title').textContent = LESSONS[id - 1].title;
    document.getElementById('lesson-content-display').innerHTML = LESSON_CONTENT[id];

    const quizArea = document.getElementById('quiz-area');
    const lessonNavFooter = document.getElementById('lesson-navigation-footer');
    const nextLessonBtn = document.getElementById('next-lesson-btn');

    if (userProgress.lessons[id]?.quizPassed) {
        quizArea.classList.add('hidden');
        lessonNavFooter.classList.remove('hidden');
        
        const nextLessonId = id + 1;
        if (nextLessonId <= LESSONS.length) {
            nextLessonBtn.onclick = () => openLesson(nextLessonId);
            nextLessonBtn.textContent = `Go to Lesson ${nextLessonId} `;
            const arrowIcon = document.createElement('i');
            arrowIcon.className = 'fas fa-arrow-right';
            nextLessonBtn.appendChild(arrowIcon);
        } else {
            nextLessonBtn.textContent = 'View Certificate ';
            const trophyIcon = document.createElement('i');
            trophyIcon.className = 'fas fa-trophy';
            nextLessonBtn.appendChild(trophyIcon);
            nextLessonBtn.onclick = () => showSection('certificate');
        }
    } else {
        quizArea.classList.remove('hidden');
        lessonNavFooter.classList.add('hidden');
        startStepByStepQuiz(id);
    }

    const wrapper = document.querySelector('.lesson-content-wrapper');
    if (wrapper) {
        wrapper.scrollTop = 0;
        wrapper.onscroll = () => updateReadProgress(id, wrapper);
        updateReadProgress(id, wrapper, true);
    }
}

function updateReadProgress(lessonId, container, init = false) {
    const scrollable = container.scrollHeight - container.clientHeight;
    const scrolled = container.scrollTop;
    let progress = 0;
    
    if (scrollable > 0) progress = Math.min(100, Math.round((scrolled / scrollable) * 100));
    if (init) {
        progress = userProgress.lessons[lessonId]?.readProgress || 0;
    } else {
        if (!userProgress.lessons[lessonId]) {
            userProgress.lessons[lessonId] = { completed: false, quizPassed: false, readProgress: 0 };
        }
        userProgress.lessons[lessonId].readProgress = progress;
        saveProgress();
    }
    
    document.getElementById('lesson-read-progress').style.width = `${progress}%`;
    document.getElementById('read-progress-percent').textContent = `${progress}%`;
}

function startStepByStepQuiz(lessonId) {
    currentQuizState = {
        lessonId,
        questions: QUIZZES[lessonId],
        currentIndex: 0,
        userAnswers: new Array(QUIZZES[lessonId].length).fill(null),
        started: true
    };
    
    document.getElementById('quiz-results').classList.add('hidden');
    document.getElementById('quiz-question-display').innerHTML = '';
    document.getElementById('quiz-navigation').classList.remove('hidden');
    document.getElementById('quiz-next-btn').onclick = handleQuizNext;
    document.getElementById('quiz-next-btn').textContent = "Next Question";
    
    renderQuizQuestion();
}

function renderQuizQuestion() {
    const state = currentQuizState;
    const q = state.questions[state.currentIndex];
    document.getElementById('quiz-step-indicator').textContent = `Question ${state.currentIndex + 1} of ${state.questions.length}`;
    
    const shuffledOptions = shuffleAnswers(q.options, q.answer);
    let html = `<div class="quiz-question-single"><h4>${q.q}</h4>`;
    
    shuffledOptions.options.forEach((opt, idx) => {
        html += `
            <div class="quiz-option" data-option="${idx}">
                <input type="radio" name="current-question" value="${idx}" id="opt-${idx}">
                <label for="opt-${idx}">${opt}</label>
            </div>`;
    });
    html += `</div>`;
    document.getElementById('quiz-question-display').innerHTML = html;

    document.querySelectorAll('.quiz-option').forEach(opt => {
        opt.onclick = () => {
            document.querySelectorAll('.quiz-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            opt.querySelector('input').checked = true;
            state.userAnswers[state.currentIndex] = {
                shuffledIndex: parseInt(opt.dataset.option, 10),
                correctIndex: shuffledOptions.correctIndex,
                original: q.answer
            };
        };
    });
}

function handleQuizNext() {
    const state = currentQuizState;
    const selectedValue = state.userAnswers[state.currentIndex];
    
    if (selectedValue === null || selectedValue === undefined) { 
        alert('Please select an answer before proceeding.'); 
        return; 
    }
    
    if (state.currentIndex < state.questions.length - 1) { 
        state.currentIndex++; 
        renderQuizQuestion(); 
    } else { 
        showQuizResults(); 
    }
}

function showQuizResults() {
    const state = currentQuizState;
    let correct = 0;
    const reviewHTML = [];
    
    state.questions.forEach((q, idx) => {
        const userAns = state.userAnswers[idx];
        let isCorrect;
        let userAnswerText;
        
        if (typeof userAns === 'object' && userAns !== null && userAns.shuffledIndex !== undefined) {
            isCorrect = userAns.shuffledIndex === userAns.correctIndex;
            userAnswerText = q.options[q.answer];
        } else if (typeof userAns === 'number') {
            isCorrect = userAns === q.answer;
            userAnswerText = q.options[userAns];
        } else { 
            isCorrect = false; 
            userAnswerText = 'Not answered'; 
        }
        
        if (isCorrect) correct++;
        const correctAnswerText = q.options[q.answer];
        reviewHTML.push(`
            <div class="review-item ${isCorrect ? 'correct' : 'incorrect'}">
                <strong>Q${idx + 1}:</strong> ${q.q}<br>
                <strong>Your answer:</strong> ${userAnswerText || 'Not answered'}<br>
                ${!isCorrect ? `<strong>Correct answer:</strong> ${correctAnswerText}<br>` : ''}
                ${!isCorrect ? `<em>Hint:</em> ${q.hint}` : ''}
            </div>`);
    });
    
    const passed = correct >= 4;
    document.getElementById('quiz-question-display').innerHTML = '';
    document.getElementById('quiz-navigation').classList.add('hidden');
    document.getElementById('quiz-results').classList.remove('hidden');
    document.getElementById('quiz-score').innerHTML = `
        <strong class="${passed ? 'result-message success' : 'result-message fail'}">
            You scored ${correct} out of ${state.questions.length}. ${passed ? '✅ You passed!' : '❌ You need 4 correct to pass.'}
        </strong>`;
    document.getElementById('quiz-review').innerHTML = reviewHTML.join('');
    document.getElementById('quiz-hints').innerHTML = '';

    if (!passed) {
        document.getElementById('retry-quiz-btn').classList.remove('hidden');
        document.getElementById('retry-quiz-btn').onclick = () => startStepByStepQuiz(state.lessonId);
        document.getElementById('finish-quiz-btn').classList.add('hidden');
        document.getElementById('quiz-hints').innerHTML = `
            <h4><i class="fas fa-lightbulb"></i> Study Tips:</h4>
            <p>Revisit the lesson sections and the glossary. Focus on understanding sessions, commits, and deterministic ticks.</p>`;
    } else {
        if (userProgress.lessons[state.lessonId]) {
            userProgress.lessons[state.lessonId].quizPassed = true;
            userProgress.lessons[state.lessonId].completed = true;
            saveProgress();
        }
        showLessonCompletedNotification(state.lessonId);
        document.getElementById('finish-quiz-btn').classList.remove('hidden');
        document.getElementById('finish-quiz-btn').onclick = () => showSection('lessons');
        document.getElementById('retry-quiz-btn').classList.add('hidden');
    }
}

function showLessonCompletedNotification(lessonId) {
    const notification = document.getElementById('lesson-completed-notification');
    document.getElementById('completed-message').textContent = `Lesson ${lessonId} Completed! 🚀`;
    notification.classList.add('show');
    setTimeout(() => notification.classList.remove('show'), 2500);
}

function renderFlashcards() {
    const grid = document.getElementById('flashcard-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    FLASHCARDS.forEach(cardInfo => {
        const wrapper = document.createElement('div');
        wrapper.className = 'flashcard-wrapper';
        const card = document.createElement('div');
        card.className = 'flashcard';
        card.innerHTML = `
            <div class="flashcard-front section-card">${cardInfo.term}</div>
            <div class="flashcard-back section-card">
                <p><strong>${cardInfo.term}</strong></p>
                <p>${cardInfo.definition}</p>
            </div>`;
        card.addEventListener('click', () => card.classList.toggle('flipped'));
        wrapper.appendChild(card);
        grid.appendChild(wrapper);
    });
}

function renderLibrary() {
    const container = document.getElementById('library-content');
    if (!container) return;
    container.innerHTML = '';
    
    LIBRARY_ENTRIES.forEach(entry => {
        const item = document.createElement('div');
        item.className = 'library-item section-card';
        item.innerHTML = `<h3>${entry.title}</h3><p>${entry.content}</p>`;
        container.appendChild(item);
    });
}

function checkCertificateEligibility() {
    const total = LESSONS.length;
    const completed = LESSONS.filter(lesson => userProgress.lessons[lesson.id]?.quizPassed).length;
    
    if (completed === total) {
        document.getElementById('certificate-message').textContent = "🎉 Congratulations! You have completed MagicBlock Academy and earned your Real-Time Gaming Certification!";
        document.getElementById('certificate-display').classList.remove('hidden');
        document.getElementById('download-certificate').classList.remove('hidden');
        document.getElementById('download-certificate').onclick = () => alert("Certificate ready! You're now certified in real-time on-chain gaming. Visit magicblock.gg to start building.");
        triggerConfetti();
    } else {
        document.getElementById('certificate-message').textContent = `Complete ${total - completed} more lesson${total - completed !== 1 ? 's' : ''} to earn your MagicBlock Academy Certification.`;
        document.getElementById('certificate-display').classList.add('hidden');
        document.getElementById('download-certificate').classList.add('hidden');
    }
}

function triggerConfetti() {
    const confettiColors = ['#E5E7EB', '#9CA3AF', '#F59E0B', '#10B981', '#6B7280'];
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti-piece';
        confetti.style.setProperty('--confetti-color', confettiColors[Math.floor(Math.random() * confettiColors.length)]);
        confetti.style.setProperty('--x', `${Math.random() * 200 - 100}vw`);
        confetti.style.setProperty('--fall-duration', `${Math.random() * 3 + 2}s`);
        confetti.style.setProperty('--fall-delay', `${Math.random() * 5}s`);
        document.body.appendChild(confetti);
        confetti.addEventListener('animationend', () => confetti.remove());
    }
}

function openDeviceDashboard() {
    const modal = document.getElementById('device-dashboard-modal');
    if (modal) modal.classList.remove('hidden');
    
    dashboardDevices = [];
    activityLog = [];
    document.getElementById('device-count').textContent = '0';
    document.getElementById('sensor-count').textContent = '0';
    document.getElementById('data-point-count').textContent = '0';
    document.getElementById('activity-log-content').innerHTML = '';
    
    logActivity('Device Dashboard opened');
    renderDeviceList();
}

function closeDeviceDashboard() {
    const modal = document.getElementById('device-dashboard-modal');
    if (modal) modal.classList.add('hidden');
}

function addVirtualDevice() {
    const deviceId = `MAGICBIT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const device = {
        id: deviceId,
        name: `MagicBlock Device ${dashboardDevices.length + 1}`,
        connected: true,
        sensors: ['temperature', 'humidity', 'motion'],
        lastUpdate: new Date().toLocaleTimeString()
    };
    
    dashboardDevices.push(device);
    logActivity(`✅ Device added: ${device.name} (${deviceId})`);
    updateDashboardStats();
    renderDeviceList();
}

function simulateSensorData() {
    if (dashboardDevices.length === 0) {
        alert('Please add at least one device first');
        return;
    }
    
    let dataPoints = 0;
    dashboardDevices.forEach(device => {
        if (device.connected) {
            device.temperature = (Math.random() * 30 + 15).toFixed(2);
            device.humidity = (Math.random() * 60 + 20).toFixed(2);
            device.lastUpdate = new Date().toLocaleTimeString();
            dataPoints += 3;
        }
    });
    
    logActivity(`📊 Sensor data simulated: ${dataPoints} data points collected`);
    updateDashboardStats();
    renderDeviceList();
}

function resetDashboard() {
    dashboardDevices = [];
    activityLog = [];
    document.getElementById('device-count').textContent = '0';
    document.getElementById('sensor-count').textContent = '0';
    document.getElementById('data-point-count').textContent = '0';
    document.getElementById('activity-log-content').innerHTML = '';
    logActivity('Dashboard reset');
    renderDeviceList();
}

function updateDashboardStats() {
    document.getElementById('device-count').textContent = dashboardDevices.filter(d => d.connected).length;
    
    let sensorCount = 0;
    dashboardDevices.forEach(d => {
        if (d.connected) sensorCount += d.sensors.length;
    });
    document.getElementById('sensor-count').textContent = sensorCount;
    
    let dataPoints = 0;
    dashboardDevices.forEach(d => {
        if (d.connected && (d.temperature || d.humidity)) dataPoints += 2;
    });
    document.getElementById('data-point-count').textContent = dataPoints;
}

function logActivity(message) {
    activityLog.push(`${new Date().toLocaleTimeString()} — ${message}`);
    if (activityLog.length > 14) activityLog.shift();
    
    const logContent = document.getElementById('activity-log-content');
    logContent.innerHTML = activityLog.map(msg => `<div class="tx-log-item">${msg}</div>`).join('');
}

function renderDeviceList() {
    const list = document.getElementById('device-list');
    if (!list) return;
    
    if (dashboardDevices.length === 0) {
        list.innerHTML = '<p class="placeholder">No devices connected. Add a device to begin.</p>';
        return;
    }
    
    list.innerHTML = dashboardDevices.map(device => `
        <div class="device-item">
            <div class="device-info">
                <h4>${device.name}</h4>
                <p>ID: ${device.id}</p>
                ${device.temperature ? `<p>Temp: ${device.temperature}°C | Humidity: ${device.humidity}%</p>` : ''}
            </div>
            <div class="device-status">
                <div class="status-indicator"></div>
                <span>Connected</span>
            </div>
        </div>
    `).join('');
}

function shuffleAnswers(options, correctAnswerIndex) {
    const indexed = options.map((opt, idx) => ({ opt, idx }));
    for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    const correctIndex = indexed.findIndex(item => item.idx === correctAnswerIndex);
    return { options: indexed.map(item => item.opt), correctIndex };
}

document.addEventListener('DOMContentLoaded', () => {
    updateStreak();
    renderLessonsList();
    renderFlashcards();
    renderLibrary();
    updateGlobalProgress();
    showSection('home');

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.getAttribute('data-section');
            if (section) showSection(section);
        });
    });

    console.log("MagicBlock Academy initialized successfully!");
});