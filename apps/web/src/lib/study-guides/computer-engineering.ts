import type { ExtraStudyTopic, StudyGuide } from "./types";

export const COMPUTER_ENGINEERING_GUIDES: Record<string, StudyGuide> = {
  normalization: {
    summary:
      "Normalization is the process of organizing tables to reduce repeated data and update problems. Each normal form removes a specific kind of dependency.",
    keyPoints: [
      "Insertion, deletion and update anomalies happen when the same fact is stored in many rows.",
      "1NF: every attribute holds atomic values and each row is unique.",
      "2NF: the table is in 1NF and no non-key attribute depends on only part of a candidate key.",
      "3NF: the table is in 2NF and no non-key attribute depends transitively on the key; every determinant is a candidate key or the dependent is a prime attribute.",
      "BCNF: every determinant is a superkey; it is stricter than 3NF.",
      "A lossless decomposition and dependency preservation are the main goals of good schema design.",
    ],
    tip: "Find the candidate keys first, list the functional dependencies, then test 2NF, 3NF and BCNF in order.",
  },
  "tcp-ip": {
    summary:
      "TCP/IP is the layered protocol suite that runs the Internet. TCP gives reliable, ordered delivery, while UDP gives fast, connectionless delivery.",
    keyPoints: [
      "TCP/IP model layers: network access (link), internet, transport and application; the five-layer view adds the physical layer.",
      "TCP uses a three-way handshake (SYN, SYN-ACK, ACK), sequence numbers, acknowledgements and retransmission.",
      "UDP has no handshake, no ordering and no delivery guarantee; it is used for DNS queries, streaming and games.",
      "IPv4 addresses are 32 bits; IPv6 addresses are 128 bits.",
      "Common ports: HTTP 80, HTTPS 443, DNS 53, SMTP 25, SSH 22, FTP 20/21.",
      "ARP maps an IP address to a MAC address on a local network; ICMP reports errors such as host unreachable.",
    ],
    tip: "Match each protocol to its layer and remember which ones use TCP and which ones use UDP.",
  },
  "binary-search-trees": {
    summary:
      "A binary search tree is a binary tree where every key in the left subtree is smaller than the root and every key in the right subtree is larger. This ordering makes search, insert and delete fast when the tree stays balanced.",
    keyPoints: [
      "BST property: left subtree keys < node key < right subtree keys, and it holds for every node.",
      "In-order traversal of a BST visits the keys in sorted ascending order.",
      "Search, insert and delete take O(h) time, where h is the height of the tree.",
      "Average height is O(log n) for random insertions, but a sorted insertion order creates a skewed tree of height O(n).",
      "Deleting a node has three cases: leaf, one child, or two children; with two children, replace it with the in-order successor or predecessor.",
      "AVL and red-black trees are balanced BST variants that keep height O(log n).",
    ],
    tip: "Draw the tree after each insert or delete, then check the in-order list to catch mistakes quickly.",
  },
  traversals: {
    summary:
      "Tree traversal is the order in which every node of a tree is visited. Depth-first orders are preorder, inorder and postorder; breadth-first order is level order.",
    keyPoints: [
      "Preorder: visit root, then left subtree, then right subtree. Used to copy or serialize a tree.",
      "Inorder: visit left subtree, then root, then right subtree. It gives sorted order for a BST.",
      "Postorder: visit left subtree, then right subtree, then root. Used to delete a tree or evaluate an expression tree.",
      "Level order uses a queue and visits nodes level by level, starting at the root.",
      "A binary tree can be rebuilt from inorder plus preorder, or inorder plus postorder, when all keys are distinct.",
      "Time complexity is O(n) for every traversal because each node is visited once; extra space is O(h) for recursion or O(w) for level order.",
    ],
    tip: "Write the traversal name with the position of the root as a reminder: Pre = root first, In = root middle, Post = root last.",
  },

  /* Extra study topics for Computer Engineering subjects that have no syllabus topics yet. */
  "computer-organization-architecture": {
    summary:
      "Computer organization describes how hardware units work together, while computer architecture describes the programmer-visible instruction set. Together they explain how a program moves through the CPU and memory.",
    keyPoints: [
      "The instruction cycle has four steps: fetch, decode, execute and store (write back).",
      "Key registers: PC (program counter), IR (instruction register), MAR (memory address register) and MDR (memory data register).",
      "Addressing modes include immediate, direct, indirect, register, indexed and relative; they decide how an operand address is formed.",
      "The memory hierarchy is registers, cache, main memory and secondary storage, trading speed for size and cost.",
      "Pipelining overlaps instruction stages; hazards are structural, data and control hazards.",
      "RISC uses simple fixed-length instructions and many registers; CISC uses complex variable-length instructions.",
    ],
    tip: "Trace one simple instruction through fetch–decode–execute and name the register and bus used at each step.",
  },
  "digital-logic": {
    summary:
      "Digital logic is the study of circuits that work with binary values 0 and 1. It covers number systems, Boolean algebra, gates, and combinational and sequential circuits.",
    keyPoints: [
      "Number systems: binary (base 2), octal (base 8), decimal (base 10) and hexadecimal (base 16).",
      "Basic gates: AND, OR, NOT; universal gates: NAND and NOR; exclusive gates: XOR and XNOR.",
      "Boolean laws such as De Morgan's theorems simplify expressions: (A + B)' = A' · B' and (A · B)' = A' + B'.",
      "A K-map groups 1s in powers of two to get a minimal sum-of-products or product-of-sums expression.",
      "Combinational circuits have no memory (adders, multiplexers, encoders, decoders); sequential circuits use flip-flops and clock.",
      "Flip-flop types: SR, JK, D and T; counters and shift registers are built from flip-flops.",
    ],
    tip: "Convert numbers in both directions and check your K-map groups against the original truth table.",
  },
  "basic-electrical-engineering": {
    summary:
      "Basic electrical engineering covers DC and AC circuit analysis, network theorems, transformers and electrical machines. It gives the tools to find voltage, current and power in a circuit.",
    keyPoints: [
      "Ohm's law: V = I × R; power: P = V × I = I²R = V²/R.",
      "Kirchhoff's Current Law: current entering a node equals current leaving it; Kirchhoff's Voltage Law: the sum of voltages around a loop is zero.",
      "Thevenin's and Norton's theorems reduce a network to an equivalent source and resistance.",
      "Superposition applies to linear circuits with more than one independent source.",
      "For sinusoidal AC: RMS value = peak / √2; average power = V_rms I_rms cos φ.",
      "A transformer changes AC voltage in the ratio of turns: V1/V2 = N1/N2 = I2/I1.",
      "DC machines use commutators; induction motors run on a rotating magnetic field and have slip.",
    ],
    tip: "Redraw the circuit for each theorem, mark node voltages, and check units and signs before choosing an answer.",
  },
  "data-communication": {
    summary:
      "Data communication studies how data moves between devices through signals and networks. It covers signals, modulation, multiplexing, transmission media, switching and error control.",
    keyPoints: [
      "A signal has amplitude, frequency, phase and bandwidth; data rate is measured in bits per second.",
      "Nyquist formula for a noiseless channel: bit rate = 2B log2 L; Shannon capacity = B log2 (1 + SNR).",
      "Modulation changes a carrier: AM changes amplitude, FM changes frequency and PM changes phase; ASK, FSK and PSK do the same for digital data.",
      "Multiplexing shares one link: FDM uses frequency bands, TDM uses time slots, and WDM uses wavelengths in fibre.",
      "Guided media are twisted pair, coaxial cable and fibre; unguided media are radio, microwave and infrared.",
      "Circuit switching reserves a path; packet switching sends packets that share links.",
      "Error detection uses parity, checksum and CRC; ARQ protocols retransmit damaged frames.",
    ],
    tip: "Know the difference between bandwidth, data rate and baud rate, and remember one formula for each layer.",
  },
  "oop-cpp": {
    summary:
      "Object-oriented programming with C++ builds programs from classes and objects. The main ideas are encapsulation, inheritance, polymorphism and abstraction.",
    keyPoints: [
      "A class is a blueprint; an object is an instance. Constructors initialize objects and destructors clean up.",
      "Access specifiers: public, private and protected control visibility.",
      "Inheritance types: public, protected and private; a derived class reuses base-class members.",
      "Function overloading is compile-time polymorphism; virtual functions give run-time polymorphism.",
      "Operator overloading lets an operator work on user-defined types while keeping its original meaning.",
      "Templates allow generic functions and classes; exceptions handle errors with try, throw and catch.",
      "STL containers such as vector, map and set save time in contests and projects.",
    ],
    tip: "For every inheritance question, check the order of construction (base first) and destruction (derived first).",
  },
  "software-engineering": {
    summary:
      "Software engineering applies a systematic process to build reliable software on time. It covers the life cycle, requirements, design, testing, maintenance and project management.",
    keyPoints: [
      "SDLC phases: planning, requirements, design, implementation, testing, deployment and maintenance.",
      "Process models: waterfall, incremental, spiral, prototyping and Agile/Scrum.",
      "Requirements are functional (what the system does) and non-functional (quality attributes such as speed and security).",
      "Good design has low coupling and high cohesion; modularity and abstraction control complexity.",
      "Testing levels: unit, integration, system and acceptance; black-box tests behaviour, white-box tests code paths.",
      "Maintenance types: corrective, adaptive, perfective and preventive.",
      "COCOMO estimates cost and effort from project size; Gantt charts and CPM track schedules.",
    ],
    tip: "Learn the difference between verification (are we building it right?) and validation (are we building the right thing?).",
  },
  "operating-system": {
    summary:
      "An operating system manages hardware and provides services to programs. It controls processes, memory, files, devices and users.",
    keyPoints: [
      "A process is a program in execution; a thread is a smaller unit of work inside a process.",
      "Scheduling algorithms: FCFS, SJF, round robin, priority and multilevel queues; compare waiting and turnaround time.",
      "Synchronization uses semaphores, mutexes and monitors to protect critical sections.",
      "Deadlock needs four conditions: mutual exclusion, hold and wait, no preemption and circular wait.",
      "Memory management uses paging, segmentation and virtual memory; page replacement policies include FIFO, LRU and optimal.",
      "Thrashing happens when the system spends more time paging than executing.",
      "File systems organize files in directories and track free space with bitmaps or linked lists.",
    ],
    tip: "Practise one scheduling and one page-replacement problem by hand; they appear often in license exams.",
  },
  "artificial-intelligence": {
    summary:
      "Artificial intelligence builds machines that perceive, reason and act. The field covers agents, search, knowledge representation, machine learning and natural language.",
    keyPoints: [
      "An agent senses its environment through percepts and acts through actuators; a rational agent chooses the action with the best expected outcome.",
      "Uninformed search: BFS uses a queue, DFS uses a stack, uniform-cost search expands the lowest-cost node.",
      "Informed search uses a heuristic: greedy best-first and A* (f = g + h); A* is optimal with an admissible heuristic.",
      "Knowledge representation uses propositional logic, first-order logic, semantic networks and frames.",
      "Expert systems have a knowledge base and an inference engine; forward chaining starts from facts, backward chaining works from a goal.",
      "Machine learning types: supervised, unsupervised and reinforcement learning.",
      "A perceptron is a basic neural unit; multilayer networks with backpropagation learn non-linear patterns.",
    ],
    tip: "Compare algorithms by completeness, optimality, time and space complexity, then apply the right one to a small graph.",
  },
  "theory-of-computation": {
    summary:
      "Theory of computation studies what machines can compute and how efficiently. It moves from finite automata to context-free grammars, Turing machines and complexity classes.",
    keyPoints: [
      "A DFA has a finite set of states, an input alphabet, a transition function, a start state and accepting states; it accepts regular languages.",
      "NFA and regular expressions are equivalent in power to DFAs; the pumping lemma proves that a language is not regular.",
      "A context-free grammar has rules that replace a non-terminal; a PDA accepts context-free languages.",
      "A Turing machine has a tape, a head, states and transition rules; it defines what is computable.",
      "The halting problem is undecidable; a language is decidable if a Turing machine always halts with an answer.",
      "Complexity classes: P (solvable in polynomial time), NP (verifiable in polynomial time), NP-complete (hardest in NP) and NP-hard.",
    ],
    tip: "Practise drawing DFAs for small languages, then convert between DFA, NFA and regular expression.",
  },
  "compiler-design": {
    summary:
      "A compiler translates a high-level language into machine code. It runs in phases: analysis of the source and synthesis of the target program.",
    keyPoints: [
      "Analysis phases: lexical analysis (tokens), syntax analysis (parse tree), semantic analysis (types and scope) and intermediate code generation.",
      "Synthesis phases: optimization and code generation, plus symbol table and error handling across all phases.",
      "Lexical analysis uses finite automata; syntax analysis uses top-down (LL) or bottom-up (LR) parsing.",
      "Parse tree shows the grammar structure; the abstract syntax tree removes unnecessary nodes.",
      "Three-address code is a common intermediate form, for example t1 = a + b.",
      "Optimization removes redundant code and improves loops without changing meaning.",
      "A cross-compiler runs on one machine and produces code for another; a bootstrapping compiler compiles itself.",
    ],
    tip: "Remember the phase order and the difference between a parse tree and a syntax tree; questions often ask which phase catches an error.",
  },
  "computer-graphics": {
    summary:
      "Computer graphics studies how images are represented and drawn by a computer. It covers display devices, raster algorithms, transformations, clipping and projections.",
    keyPoints: [
      "Raster displays store pixels in a frame buffer; vector displays draw line segments directly.",
      "Line algorithms: DDA and Bresenham's line algorithm; Bresenham's circle algorithm uses integer arithmetic.",
      "2D transformations are translation, rotation, scaling and reflection, applied with matrices; homogeneous coordinates combine them.",
      "Clipping removes parts outside the view window; common algorithms are Cohen–Sutherland (lines) and Sutherland–Hodgman (polygons).",
      "3D modeling uses wireframe, surface and solid representations; projections are parallel and perspective.",
      "Hidden-surface removal decides which faces are visible; depth-buffer (z-buffer) and painter's algorithm are common methods.",
      "Colour models: RGB for screens, CMYK for printing, HSV for human colour selection.",
    ],
    tip: "Write transformation matrices for translation, rotation and scaling, and test them on the unit square.",
  },
};

/** Extra topics for Computer Engineering subjects that have no syllabus topics in the catalog yet. */
export const COMPUTER_ENGINEERING_EXTRA_TOPICS: ExtraStudyTopic[] = [
  {
    subjectSlug: "computer-organization-architecture",
    slug: "computer-organization-architecture",
    name: "Computer Organization and Architecture",
  },
  { subjectSlug: "digital-logic", slug: "digital-logic", name: "Digital Logic" },
  {
    subjectSlug: "basic-electrical-engineering",
    slug: "basic-electrical-engineering",
    name: "Basic Electrical Engineering",
  },
  { subjectSlug: "data-communication", slug: "data-communication", name: "Data Communication" },
  { subjectSlug: "oop-cpp", slug: "oop-cpp", name: "OOP with C++" },
  { subjectSlug: "software-engineering", slug: "software-engineering", name: "Software Engineering" },
  { subjectSlug: "operating-system", slug: "operating-system", name: "Operating System" },
  {
    subjectSlug: "artificial-intelligence",
    slug: "artificial-intelligence",
    name: "Artificial Intelligence",
  },
  {
    subjectSlug: "theory-of-computation",
    slug: "theory-of-computation",
    name: "Theory of Computation",
  },
  { subjectSlug: "compiler-design", slug: "compiler-design", name: "Compiler Design and Construction" },
  { subjectSlug: "computer-graphics", slug: "computer-graphics", name: "Computer Graphics" },
];
