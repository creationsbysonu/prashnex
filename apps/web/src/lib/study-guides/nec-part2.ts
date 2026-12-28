import type { StudyGuide } from "./types";

export const NEC_GUIDES_PART2: Record<string, StudyGuide> = {
  /* Computer Engineering Practice — Theory of Computation and Graphics */
  "ch6-finite-automata": {
    summary:
      "Finite automata are the simplest models of computation and accept regular languages. A DFA has one transition per state and symbol, while an NFA can have several.",
    keyPoints: [
      "A finite automaton has states, an input alphabet, a transition function, a start state and accepting states.",
      "A DFA accepts a string if it ends in an accepting state after reading every input symbol.",
      "An NFA can have zero, one or more transitions for a symbol; it accepts if any path reaches an accepting state.",
      "DFA and NFA accept the same class of languages (regular languages); every NFA can be converted to an equivalent DFA by subset construction.",
      "Regular expressions use union (|), concatenation and Kleene star (*); they describe regular languages.",
      "The pumping lemma gives a way to prove that a language is not regular.",
      "Closure properties: regular languages are closed under union, intersection, complement, concatenation and star.",
    ],
    tip: "Draw transition tables for small DFAs and use subset construction step by step; check the start state and final states carefully.",
  },
  "ch6-context-free-languages": {
    summary:
      "Context-free languages are described by context-free grammars and recognized by pushdown automata. They are more powerful than regular languages because they can count and nest symbols.",
    keyPoints: [
      "A context-free grammar has variables (non-terminals), terminals, rules A → α and a start symbol.",
      "A derivation replaces a variable using a rule until a string of terminals is produced.",
      "Leftmost derivation expands the leftmost variable first; a parse tree shows the derivation structure.",
      "A pushdown automaton (PDA) is an NFA with a stack; it accepts context-free languages by final state or empty stack.",
      "Chomsky normal form has rules A → BC or A → a; Greibach normal form has rules with a terminal first.",
      "Ambiguous grammars have two parse trees for the same string; inherently ambiguous languages have no unambiguous grammar.",
      "The pumping lemma for context-free languages proves some languages are not context-free.",
      "Deterministic context-free languages are accepted by a DPDA and include most programming-language syntax.",
    ],
    tip: "For grammar questions, derive the string step by step and draw the parse tree; check that each rule matches exactly what is replaced.",
  },
  "ch6-turing-machines": {
    summary:
      "A Turing machine is a general model of computation with an infinite tape and a movable head. It defines what can be computed and leads to undecidable problems and complexity classes.",
    keyPoints: [
      "A Turing machine has a finite set of states, a tape alphabet, a transition function, a start state, blank symbol and accepting states.",
      "In one step it reads a symbol, writes a symbol, moves the head left or right and changes state.",
      "A language is recursively enumerable if a Turing machine accepts it; it is recursive (decidable) if the machine always halts and answers yes or no.",
      "The halting problem (does a given machine halt on a given input?) is undecidable.",
      "Church–Turing thesis: any effective computation can be carried out by a Turing machine.",
      "Complexity classes: P (deterministic polynomial time), NP (nondeterministic polynomial time), NP-complete and NP-hard.",
      "SAT is NP-complete; if any NP-complete problem is in P then P = NP.",
      "Decidable problems have algorithms; undecidable problems do not, no matter how much time or memory is allowed.",
    ],
    tip: "Learn one undecidable problem and one NP-complete problem, and remember the definitions of P, NP and NP-complete.",
  },
  "ch6-graphics-fundamentals": {
    summary:
      "Computer graphics studies how images are created, stored and displayed. It covers display devices, colour models, and algorithms for drawing lines, circles and polygons.",
    keyPoints: [
      "A raster display stores an image as a grid of pixels in a frame buffer; a vector display draws lines directly.",
      "Resolution is the number of pixels; aspect ratio is width / height; colour depth is the number of bits per pixel.",
      "RGB is an additive colour model for screens; CMYK is subtractive for printing; HSV separates hue, saturation and value.",
      "DDA draws a line using floating-point steps; Bresenham's line algorithm uses only integer arithmetic.",
      "Bresenham's circle algorithm uses symmetry and a decision parameter to choose the next pixel.",
      "A polygon can be filled with scan-line fill using an edge table and active edge table.",
      "Anti-aliasing smooths jagged edges by blending colours; transformations move shapes in 2D and 3D.",
    ],
    tip: "Remember that Bresenham uses integer math while DDA uses floating point, and know the RGB and CMYK colour models.",
  },
  "ch6-2d-transformations-clipping": {
    summary:
      "2D transformations move, rotate, scale and reflect objects, and clipping removes parts outside the view window. Homogeneous coordinates let all transformations use matrix multiplication.",
    keyPoints: [
      "Translation: x' = x + tx, y' = y + ty; rotation by angle θ: x' = x cos θ − y sin θ, y' = x sin θ + y cos θ.",
      "Scaling: x' = sx · x, y' = sy · y; reflection about the x-axis: y' = −y.",
      "Homogeneous coordinates use (x, y, 1) and 3×3 matrices so translation is also a matrix multiplication.",
      "Transformation order matters: rotating then translating differs from translating then rotating.",
      "Composite transformation multiplies matrices in the order the operations must apply to a point.",
      "Cohen–Sutherland clipping clips lines using region codes (inside, left, right, top, bottom) and intersection tests.",
      "Sutherland–Hodgman clips a polygon against each window edge in turn; Liang–Barsky is a faster line-clipping method.",
    ],
    tip: "Write the 3×3 matrices for translation, rotation and scaling, and multiply them in the correct order for the given sequence.",
  },
  "ch6-3d-transformations-projections": {
    summary:
      "3D transformations extend 2D operations to three dimensions, and projections map 3D objects onto a 2D screen. Projections are parallel or perspective.",
    keyPoints: [
      "3D translation uses tx, ty, tz; scaling uses sx, sy, sz; rotations are around the x, y or z axis.",
      "Rotation about the z-axis leaves z unchanged and follows the 2D rotation formula in x and y.",
      "Homogeneous 3D coordinates use (x, y, z, 1) and 4×4 matrices.",
      "Parallel projection keeps parallel lines parallel; orthographic projection projects along one axis and keeps true lengths for faces parallel to the plane.",
      "Perspective projection makes distant objects smaller and uses a centre of projection (viewpoint).",
      "Viewing pipeline: model transformation, view transformation, projection, clipping and viewport mapping.",
      "Hidden-surface removal uses the depth buffer (z-buffer) or painter's algorithm; back-face culling removes faces turned away from the viewer.",
      "Shading models include flat, Gouraud and Phong shading.",
    ],
    tip: "Compare parallel and perspective projection in a small table, and remember the viewing pipeline order.",
  },

  /* Computer Engineering Practice — Data Structures, Database and OS */
  "ch7-data-structures-complexity": {
    summary:
      "Data structures organize data so that operations are fast, and algorithm complexity measures how running time grows with input size. Big-O notation describes the upper bound of growth.",
    keyPoints: [
      "Arrays give O(1) random access but O(n) insertion or deletion; linked lists give O(1) insert/delete when the node is known but O(n) search.",
      "A stack is LIFO (push, pop, peek) and is used for recursion, expression evaluation and undo; a queue is FIFO (enqueue, dequeue) and is used for BFS and scheduling.",
      "Big-O gives an upper bound; Ω (omega) gives a lower bound; Θ (theta) gives a tight bound.",
      "Common growth rates from slow to fast: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), O(n!).",
      "Recurrence T(n) = 2T(n/2) + n solves to O(n log n) by the master theorem; T(n) = T(n/2) + 1 gives O(log n).",
      "Space complexity counts extra memory beyond the input; in-place algorithms use O(1) or O(log n) extra space.",
      "Hashing gives average O(1) search, insert and delete; collisions are handled by chaining or open addressing.",
    ],
    tip: "For each data structure, know the time for search, insert and delete in the average and worst case.",
  },
  "ch7-trees-sorting-hashing-graphs": {
    summary:
      "Trees, sorting, hashing and graphs are core tools for organizing and processing data. Questions test properties, traversals and complexity of each method.",
    keyPoints: [
      "A binary tree has at most two children per node; a full binary tree has 0 or 2 children; a complete tree fills levels from left to right.",
      "BST inorder traversal is sorted; a heap is a complete binary tree where parent ≥ children (max-heap) or ≤ children (min-heap).",
      "AVL tree keeps balance factor −1, 0 or 1 with rotations; B-tree is used for disk storage and databases.",
      "Sorting: bubble, selection and insertion are O(n²); merge and heap sort are O(n log n) worst case; quick sort is O(n log n) average and O(n²) worst.",
      "Merge and heap sort are comparison sorts; counting, radix and bucket sorts are non-comparison sorts with linear time under conditions.",
      "Graph representations: adjacency matrix (O(V²) memory) and adjacency list (O(V + E) memory).",
      "BFS uses a queue and finds shortest paths in unweighted graphs; DFS uses a stack or recursion and finds cycles and connected components.",
      "Minimum spanning tree: Kruskal (sort edges, union-find) and Prim (grow from one vertex); shortest path: Dijkstra for non-negative weights, Bellman–Ford for negative weights, Floyd–Warshall for all pairs.",
    ],
    tip: "Compare sorting algorithms by best, average and worst time, stability and extra space; practise BFS and DFS orders on a small graph.",
  },
  "ch7-data-models-normalization-sql": {
    summary:
      "Data models describe how data is organized, normalization reduces redundancy, and SQL queries and changes relational data. The relational model uses tables, keys and integrity rules.",
    keyPoints: [
      "Relational model terms: relation (table), tuple (row), attribute (column), domain (allowed values) and key.",
      "A primary key uniquely identifies a row; a foreign key refers to a primary key of another table and enforces referential integrity.",
      "ER model uses entities, attributes and relationships (1:1, 1:N, M:N); a weak entity depends on another entity.",
      "1NF removes repeating groups; 2NF removes partial dependencies; 3NF removes transitive dependencies; BCNF requires every determinant to be a superkey.",
      "SQL categories: DDL (CREATE, ALTER, DROP), DML (INSERT, UPDATE, DELETE) and DCL (GRANT, REVOKE); TCL handles COMMIT, ROLLBACK and SAVEPOINT.",
      "Joins: INNER join returns matching rows; LEFT/RIGHT outer joins keep unmatched rows from one table; CROSS join is a Cartesian product.",
      "GROUP BY groups rows for aggregate functions (COUNT, SUM, AVG, MIN, MAX) and HAVING filters groups; WHERE filters rows before grouping.",
      "A view is a virtual table defined by a query; an index speeds lookups but adds write cost.",
    ],
    tip: "Write the SQL clause order (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY) and remember that NULL is not equal to anything.",
  },
  "ch7-transactions-concurrency": {
    summary:
      "Transactions group database operations so they succeed or fail as one unit, and concurrency control keeps simultaneous users from corrupting data. Recovery restores the database after failure.",
    keyPoints: [
      "ACID properties: Atomicity (all or nothing), Consistency (valid state), Isolation (concurrent transactions do not interfere) and Durability (committed data survives failure).",
      "Transaction states: active, partially committed, committed, failed and aborted.",
      "Concurrency problems: lost update, dirty read, non-repeatable read and phantom read.",
      "Locking: shared (read) locks and exclusive (write) locks; two-phase locking has a growing and a shrinking phase.",
      "Deadlock happens when transactions wait for each other's locks; prevention uses timestamps or wait-die/wound-wait, and detection uses a wait-for graph.",
      "Serializability: conflict serializable schedules have an acyclic precedence graph; view serializability is broader.",
      "Log-based recovery uses undo and redo; a check-point reduces recovery time. ARIES is a common recovery algorithm.",
      "Isolation levels in SQL: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ and SERIALIZABLE.",
    ],
    tip: "For schedule questions, draw the precedence graph; a cycle means the schedule is not conflict serializable.",
  },
  "ch7-os-processes-scheduling": {
    summary:
      "An operating system runs processes and decides which one uses the CPU next. Process states and scheduling algorithms explain how the OS shares time among tasks.",
    keyPoints: [
      "Process states: new, ready, running, waiting (blocked) and terminated.",
      "A process control block (PCB) stores PID, state, program counter, registers, memory limits and open files.",
      "A thread shares the process address space and resources; a process has its own address space.",
      "Scheduling criteria: CPU utilization, throughput, turnaround time, waiting time and response time.",
      "FCFS is simple but can cause the convoy effect; SJF gives minimum average waiting time but needs burst-time knowledge and can starve long jobs.",
      "Round robin gives each process a time quantum; smaller quantum improves response but increases context-switch overhead.",
      "Priority scheduling can starve low-priority processes; aging raises priority over time.",
      "Context switching saves the old process state and loads the new one; it is pure overhead.",
    ],
    tip: "Draw a Gantt chart for every scheduling question and compute waiting and turnaround time from the chart.",
  },
  "ch7-memory-management-file-systems": {
    summary:
      "Memory management decides where processes live in memory, and file systems organize data on storage. Paging, segmentation and virtual memory let programs use more memory than is physically present.",
    keyPoints: [
      "Contiguous allocation suffers from external fragmentation; fixed partitions suffer from internal fragmentation.",
      "Paging divides memory into fixed-size frames and programs into pages; a page table maps pages to frames.",
      "Segmentation divides a program into logical segments (code, data, stack) with variable sizes and a segment table.",
      "A TLB caches page-table entries to speed address translation; a page fault occurs when the page is not in memory.",
      "Page replacement: FIFO, LRU, optimal (OPT) and clock; Belady's anomaly can occur with FIFO.",
      "Thrashing occurs when the system spends most time swapping pages; the working-set model limits it.",
      "File allocation methods: contiguous, linked and indexed; free space is tracked with bit vectors, linked lists or grouping.",
      "Disk scheduling: FCFS, SSTF, SCAN, C-SCAN and LOOK reduce seek time; a directory stores file names and metadata.",
    ],
    tip: "Practise page-replacement traces and disk-scheduling head movement; write each step in a table to avoid mistakes.",
  },

  /* Computer Engineering Practice — Software Engineering */
  "ch8-software-process-requirements": {
    summary:
      "A software process organizes the work of building software, and requirements define what the system must do. Clear requirements reduce rework and project failure.",
    keyPoints: [
      "SDLC phases: planning, requirements analysis, design, implementation, testing, deployment and maintenance.",
      "Waterfall is sequential and document-driven; incremental builds working parts; spiral adds risk analysis; Agile delivers in short iterations.",
      "Scrum uses sprints, product backlog, daily stand-up, sprint review and retrospective; roles are product owner, Scrum master and development team.",
      "Requirements are functional (services the system provides) and non-functional (performance, security, usability, reliability).",
      "Requirement engineering steps: elicitation, analysis, specification, validation and management.",
      "Requirements must be complete, consistent, unambiguous, verifiable and traceable.",
      "Use cases describe actor interactions with the system; user stories use the form 'As a … I want … so that …'.",
    ],
    tip: "Learn one process model per project type (small, risky, changing requirements) and the difference between functional and non-functional requirements.",
  },
  "ch8-software-design-architecture": {
    summary:
      "Software design turns requirements into a structure of modules, data and interfaces, and architecture describes the overall organization. Good design controls complexity and supports change.",
    keyPoints: [
      "Design principles: abstraction, modularity, information hiding, coupling and cohesion.",
      "High cohesion means a module does one related job; low coupling means modules depend on each other as little as possible.",
      "Architecture styles: layered, client–server, MVC, microservices, event-driven and pipe-and-filter.",
      "Architectural views describe modules, components, deployment and data; design patterns solve recurring problems (Singleton, Factory, Observer, Strategy, Adapter).",
      "UML diagrams: class diagram for static structure, sequence diagram for interactions, state diagram for object states, use case diagram for requirements.",
      "Design tools: data flow diagrams (DFD), structure charts and entity-relationship diagrams.",
      "Design must consider performance, security, maintainability, scalability and cost.",
    ],
    tip: "For design questions, check whether a proposed design increases cohesion and reduces coupling; use patterns by problem, not by name.",
  },
  "ch8-software-testing-quality": {
    summary:
      "Software testing finds defects, and quality management builds processes that prevent them. Testing checks the program against requirements at several levels.",
    keyPoints: [
      "Testing levels: unit, integration, system and acceptance testing; regression testing checks that changes did not break old features.",
      "Black-box testing uses inputs and outputs (equivalence partitioning, boundary value analysis, decision tables).",
      "White-box testing uses code structure (statement, branch, path coverage, cyclomatic complexity).",
      "Cyclomatic complexity = E − N + 2 for a connected graph, or number of decision points + 1; it shows how many paths need testing.",
      "Verification asks 'Are we building the product right?'; validation asks 'Are we building the right product?'.",
      "Testing types: alpha (in-house), beta (real users), stress, load, performance, security and usability testing.",
      "Bug life cycle: new, assigned, open, fixed, retest, verified, closed; severity and priority decide how soon it is fixed.",
      "Quality assurance is process-oriented; quality control is product-oriented through inspection and testing.",
    ],
    tip: "Know when to use black-box versus white-box testing and be able to compute cyclomatic complexity from a small flow graph.",
  },
  "ch8-oo-fundamentals-analysis": {
    summary:
      "Object-oriented analysis models a problem as objects, classes and relationships before design begins. The core ideas are encapsulation, abstraction, inheritance and polymorphism.",
    keyPoints: [
      "An object has state (attributes), behaviour (methods) and identity; a class is the blueprint for objects.",
      "Encapsulation hides data behind methods; abstraction keeps only the important details.",
      "Inheritance forms a generalisation–specialisation relationship (is-a); aggregation and composition describe whole–part relationships (has-a).",
      "Polymorphism lets one interface stand for different implementations at run time.",
      "Object-oriented analysis steps: identify actors, use cases, classes, attributes, relationships and responsibilities.",
      "CRC cards record Class, Responsibilities and Collaborators; class diagrams show associations, multiplicities and inheritance.",
      "A domain model describes the problem without implementation details.",
    ],
    tip: "Use 'is-a' for inheritance and 'has-a' for aggregation; test each candidate class with these two questions.",
  },
  "ch8-oo-design": {
    summary:
      "Object-oriented design turns the analysis model into classes, interfaces and interaction patterns. It assigns responsibilities and chooses how objects collaborate.",
    keyPoints: [
      "SOLID principles: Single responsibility, Open/closed, Liskov substitution, Interface segregation and Dependency inversion.",
      "GRASP patterns assign responsibilities: Information Expert, Creator, Controller, Low Coupling, High Cohesion and Protected Variations.",
      "Class relationships: association, aggregation (weak part ownership), composition (strong ownership), dependency and inheritance.",
      "Design patterns are grouped as creational (Factory, Singleton, Builder), structural (Adapter, Decorator, Facade, Proxy) and behavioural (Observer, Strategy, Command, State).",
      "Sequence diagrams show messages in time order; state diagrams show how an object changes state.",
      "An interface defines a contract; programming to an interface reduces coupling.",
      "Information hiding keeps internal design details from other classes.",
    ],
    tip: "Match each principle or pattern to its purpose; remember SOLID is about class design, not project management.",
  },
  "ch8-oo-implementation": {
    summary:
      "Object-oriented implementation writes the design in a programming language and checks that it meets the design model. It includes coding standards, refactoring and unit tests.",
    keyPoints: [
      "Map design classes to language classes, attributes to fields and responsibilities to methods.",
      "Constructors initialise new objects; destructors/finalisers release resources; use dependency injection to decouple classes.",
      "Exceptions signal unusual conditions; catch only what you can handle and avoid empty catch blocks.",
      "Generic collections and interfaces allow flexible, type-safe code.",
      "Refactoring improves internal structure without changing behaviour (renaming, extracting methods, removing duplication).",
      "Unit tests (for example JUnit/xUnit) test one class or method at a time and are run often.",
      "Code reviews and coding standards improve readability and reduce defects.",
      "Documentation should explain why design choices were made, not repeat code line by line.",
    ],
    tip: "Remember the difference between an abstract class (may have code and state) and an interface (only a contract in most languages).",
  },

  /* Computer Engineering Practice — Artificial Intelligence */
  "ch9-ai-foundations-agents": {
    summary:
      "Artificial intelligence studies agents that perceive their environment and choose actions to achieve goals. It combines search, knowledge representation, learning and reasoning.",
    keyPoints: [
      "An agent is a function from percept history to actions; a rational agent chooses the action that maximises expected performance.",
      "Agents are described by PEAS: Performance measure, Environment, Actuators and Sensors.",
      "Environment types: fully observable or partially observable, deterministic or stochastic, episodic or sequential, static or dynamic, discrete or continuous, single-agent or multi-agent.",
      "Agent types: simple reflex, model-based reflex, goal-based, utility-based and learning agents.",
      "The four Turing-test capabilities: natural language processing, knowledge representation, automated reasoning and machine learning.",
      "AI differs from ordinary programming by handling uncertainty, partial information and search over many choices.",
      "Strong AI claims general intelligence; weak AI claims machines can simulate intelligent behaviour.",
    ],
    tip: "Practise identifying an environment's properties and choosing the simplest agent type that can succeed in it.",
  },
  "ch9-search-game-playing": {
    summary:
      "Search finds a sequence of actions from the start state to a goal state, and game playing searches for the best move against an opponent. The right algorithm depends on completeness, optimality and cost.",
    keyPoints: [
      "A search problem has an initial state, actions, transition model, goal test and path cost.",
      "Uninformed search: breadth-first (complete, optimal for unit cost, O(b^d) memory), depth-first (low memory, not optimal), depth-limited and iterative deepening.",
      "Uniform-cost search expands the node with the lowest path cost and is optimal for non-negative costs.",
      "Informed search uses a heuristic h(n): greedy best-first search is fast but not optimal; A* uses f(n) = g(n) + h(n) and is optimal if h is admissible.",
      "Admissible heuristic never overestimates the true cost; consistent heuristic satisfies h(n) ≤ c(n, n') + h(n').",
      "Hill climbing can get stuck in local maxima; simulated annealing and genetic algorithms avoid some local traps.",
      "Adversarial search: minimax assumes an optimal opponent; alpha–beta pruning skips branches without changing the result; evaluation functions cut off depth.",
      "Monte Carlo tree search samples playouts and is used in games such as Go.",
    ],
    tip: "Compare BFS, DFS, uniform-cost and A* by completeness, optimality, time and space, and check whether a heuristic is admissible.",
  },
  "ch9-knowledge-representation": {
    summary:
      "Knowledge representation stores what an intelligent system knows in a form that supports reasoning. Common methods are logic, semantic networks, frames and production rules.",
    keyPoints: [
      "Propositional logic uses propositions and connectives (¬, ∧, ∨, →, ↔); truth tables check validity.",
      "First-order logic adds objects, predicates, functions and quantifiers (∀ universal, ∃ existential).",
      "An interpretation assigns meaning to symbols; a formula is satisfiable if some interpretation makes it true.",
      "Proof methods: forward chaining (data-driven) and backward chaining (goal-driven); resolution is a general proof rule.",
      "Semantic networks represent objects and is-a/part-of relations as a graph.",
      "Frames represent concepts as structured objects with slots and default values.",
      "Production rules have the form IF condition THEN action and are used in rule-based systems.",
      "Ontologies define shared concepts and relations for a domain; description logics support taxonomic reasoning.",
    ],
    tip: "Translate short English statements into logic, then check with a truth table or a resolution step.",
  },
  "ch9-expert-systems-nlp": {
    summary:
      "Expert systems capture human specialist knowledge as rules, and natural language processing helps computers understand and generate human language. Both use knowledge and inference to solve practical tasks.",
    keyPoints: [
      "An expert system has a knowledge base, inference engine, working memory and user interface.",
      "Forward chaining starts with known facts and applies rules to reach conclusions; backward chaining starts with a hypothesis and looks for support.",
      "Rule-based systems use IF–THEN rules; uncertainty is handled with certainty factors or Bayesian reasoning.",
      "Knowledge acquisition from experts is the main bottleneck in building expert systems.",
      "NLP levels: lexical, syntactic, semantic, discourse and pragmatic analysis.",
      "NLP tasks include tokenization, part-of-speech tagging, parsing, named-entity recognition, machine translation and sentiment analysis.",
      "Classical NLP uses rules and statistical models; modern NLP uses word embeddings and transformer models.",
      "Challenges: ambiguity, context, sarcasm, spelling errors and languages with limited data such as Nepali.",
    ],
    tip: "Learn the parts of an expert system and the difference between forward and backward chaining; they are common exam questions.",
  },
  "ch9-machine-learning": {
    summary:
      "Machine learning builds models that improve with data instead of following hand-written rules. The main types are supervised, unsupervised and reinforcement learning.",
    keyPoints: [
      "Supervised learning uses labelled data; classification predicts classes and regression predicts numbers.",
      "Unsupervised learning finds patterns in unlabelled data through clustering (k-means) and dimensionality reduction (PCA).",
      "Reinforcement learning trains an agent through rewards and penalties (Q-learning, policy gradients).",
      "Training set, validation set and test set must be separate; underfitting means the model is too simple and overfitting means it memorises training data.",
      "Bias–variance trade-off: high bias causes underfitting and high variance causes overfitting; regularisation and more data reduce overfitting.",
      "Classification metrics: accuracy, precision, recall, F1 score and confusion matrix; regression metrics: mean squared error and R².",
      "Common algorithms: linear and logistic regression, decision trees, random forest, support vector machines, k-nearest neighbours and naive Bayes.",
      "Cross-validation gives a more reliable estimate of model performance.",
    ],
    tip: "Match each algorithm to a task (classification or regression) and know precision, recall and overfitting in plain words.",
  },
  "ch9-neural-networks": {
    summary:
      "Neural networks are layered models inspired by the brain that learn patterns from data. A network has an input layer, hidden layers and an output layer connected by weighted edges.",
    keyPoints: [
      "A perceptron computes a weighted sum plus bias and applies an activation function; it can only separate linearly separable data.",
      "Common activation functions: sigmoid, tanh, ReLU and softmax for multiclass output.",
      "A multilayer perceptron with one hidden layer can approximate continuous functions (universal approximation).",
      "Forward propagation computes outputs layer by layer; the loss function measures the error.",
      "Backpropagation applies the chain rule to find gradients, and gradient descent updates weights in the direction that reduces loss.",
      "Learning rate too large causes oscillation; too small makes training slow. Batch size controls how many samples update the weights at once.",
      "Convolutional neural networks (CNNs) use shared weights and pooling for images; recurrent neural networks (RNNs) and LSTMs handle sequences.",
      "Dropout and weight decay reduce overfitting; deep learning needs large data and compute.",
    ],
    tip: "Trace forward propagation for a tiny network by hand, then remember which activation is used at the output for classification.",
  },

  /* Project Planning, Design and Implementation */
  "ch10-engineering-drawings": {
    summary:
      "Engineering drawings communicate design through standard views, dimensions and symbols. Orthographic projections show an object from front, top and side on one sheet.",
    keyPoints: [
      "Orthographic projection uses parallel lines to show true shape; first-angle projection is standard in Nepal and ISO, third-angle in the USA.",
      "In first-angle projection, the top view is placed below the front view and the right-side view is placed on the left.",
      "Line types: visible outlines (thick continuous), hidden edges (dashed), centre lines (chain), dimension lines (thin) and cutting-plane lines.",
      "Scales represent objects as reduced (1:100), full (1:1) or enlarged (2:1) drawings.",
      "Dimensioning shows length, width, height, radius (R), diameter (Ø), angles and tolerances; never repeat a dimension.",
      "Sectional views show internal details with hatching; broken-out and full sections remove part of the object.",
      "Isometric drawing shows three faces with axes at 120°; it is useful for 3D views of machines and buildings.",
      "Standard symbols show surface finish, welding, material and electrical components.",
    ],
    tip: "Practise drawing front, top and side views of simple blocks, and remember the placement rule for first-angle projection.",
  },
  "ch10-engineering-economics": {
    summary:
      "Engineering economics compares projects by cost and benefit over time. It uses the time value of money to compare alternatives with different cash flows.",
    keyPoints: [
      "Time value of money: a rupee today is worth more than a rupee later because it can earn interest.",
      "Simple interest = P × n × i; compound amount F = P(1 + i)^n; present worth P = F / (1 + i)^n.",
      "Nominal and effective interest rates differ when compounding is more than once a year: effective i = (1 + r/m)^m − 1.",
      "Annual worth converts all cash flows to an equal yearly amount; future worth converts them to a value at the end of the project.",
      "Net present value (NPV) discounts all cash flows to today; accept a project when NPV > 0.",
      "Internal rate of return (IRR) is the discount rate where NPV = 0; accept when IRR ≥ minimum attractive rate of return.",
      "Benefit–cost ratio = present worth of benefits / present worth of costs; payback period is the time to recover the investment.",
      "Depreciation methods: straight line, declining balance and sum-of-years digits; replacement analysis compares the defender and challenger.",
    ],
    tip: "For comparison problems, draw a cash-flow diagram and use the same time base before comparing NPV or annual worth.",
  },
  "ch10-project-planning-scheduling": {
    summary:
      "Project planning breaks work into tasks, and scheduling puts those tasks in order with time and resources. Network techniques such as CPM and PERT find the critical path.",
    keyPoints: [
      "Work breakdown structure (WBS) divides the project into manageable work packages.",
      "A Gantt chart is a bar chart of tasks against time; it is easy to read but shows dependencies less clearly than a network.",
      "CPM uses deterministic activity times and finds the longest path; PERT uses three time estimates (optimistic, most likely, pessimistic) and weighted average te = (a + 4m + b)/6.",
      "Earliest start/finish are found by a forward pass; latest start/finish by a backward pass.",
      "Critical path activities have zero total float and determine the minimum project duration.",
      "Float (slack) = latest start − earliest start; activities on the critical path have no flexibility.",
      "Resource levelling smooths peaks in resource demand without changing the project duration if possible; crashing adds resources to shorten the critical path at extra cost.",
      "Project progress is tracked with S-curves, earned value and milestone reviews.",
    ],
    tip: "Draw the network from the activity list, do the forward and backward passes, then identify float and the critical path.",
  },
  "ch10-project-management": {
    summary:
      "Project management plans, organizes and controls a project to deliver its scope on time, within budget and at the required quality. It covers the whole project life cycle.",
    keyPoints: [
      "A project has a temporary nature, a clear start and end, unique deliverables and defined resources.",
      "Project knowledge areas include scope, schedule, cost, quality, resource, communication, risk, procurement and stakeholder management.",
      "Scope management defines what is included and prevents scope creep through change control.",
      "The triple constraint is scope, time and cost; quality sits inside the triangle and changes to one affect the others.",
      "Risk management steps: identify risks, assess probability and impact, plan responses (avoid, reduce, transfer, accept) and monitor.",
      "Earned value: EV = budgeted cost of work performed; CPI = EV / AC and SPI = EV / PV; CPI or SPI below 1 means over budget or behind schedule.",
      "Team leadership uses motivation theories such as Maslow's hierarchy and Herzberg's two factors.",
      "Project closure includes acceptance, lessons learned and handover.",
    ],
    tip: "Remember the triple constraint and how CPI and SPI are calculated; they are common numerical questions.",
  },
  "ch10-professional-practice": {
    summary:
      "Professional practice sets the standards, ethics and legal duties of an engineer. Engineers must protect public safety, act honestly and work within the law and their competence.",
    keyPoints: [
      "Engineering ethics: hold public safety, health and welfare paramount; be honest and objective; avoid conflicts of interest.",
      "An engineer should work only within their area of competence and seek expert help when needed.",
      "A code of conduct covers integrity, confidentiality, fair competition and respect for colleagues.",
      "Contracts set out scope, price, time, quality, obligations and dispute resolution; common types are lump-sum, item-rate and cost-plus.",
      "Professional liability can arise from negligence, breach of contract or misrepresentation.",
      "Sustainable development balances economic, social and environmental needs for present and future generations.",
      "Continuing professional development keeps knowledge current; mentoring and peer review improve practice.",
      "Whistle-blowing is raising a serious public-safety concern through proper channels when internal action fails.",
    ],
    tip: "When an ethics scenario is given, choose the answer that protects public safety and follows the code of conduct.",
  },
  "ch10-nec-act-regulations": {
    summary:
      "The Nepal Engineering Council Act, 2055 (1999) established the Nepal Engineering Council (NEC) to regulate engineering education and practice. It registers engineers and sets standards for professional conduct.",
    keyPoints: [
      "The Nepal Engineering Council Act, 2055 (1999) created the Council; the Council works under the Ministry responsible for physical infrastructure/education as provided by law.",
      "The Council registers engineers with recognised qualifications and issues licences/certificates to practice.",
      "The Council has the power to recognise engineering colleges and courses, prescribe curricula and conduct examinations.",
      "Registered engineers must follow the NEC code of ethics and can face disciplinary action, including suspension or cancellation of registration.",
      "The Act defines offences such as practising without registration or using a false title and sets penalties.",
      "The Council maintains a register of engineers by discipline, such as civil, electrical, electronic, computer, mechanical, agriculture and architecture.",
      "Regulations made under the Act cover registration procedures, professional conduct and continuing practice requirements.",
      "The Council also promotes research, training and coordination among engineering institutions.",
    ],
    tip: "Know the Act's year (2055 BS / 1999 AD), the Council's main functions and the rule that practice requires NEC registration.",
  },
};
