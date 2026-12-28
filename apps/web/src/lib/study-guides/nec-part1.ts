import type { StudyGuide } from "./types";

export const NEC_GUIDES_PART1: Record<string, StudyGuide> = {
  /* Fundamentals — Basic Electrical and Electronics */
  "ch1-circuit-laws": {
    summary:
      "Circuit laws and network theorems are the basic tools for finding current, voltage and power in electrical networks. They apply to DC and, with care, to AC circuits.",
    keyPoints: [
      "Ohm's law: V = I × R; power: P = V × I = I²R = V²/R.",
      "Kirchhoff's Current Law (KCL): the sum of currents entering a node equals the sum leaving it.",
      "Kirchhoff's Voltage Law (KVL): the algebraic sum of voltages around any closed loop is zero.",
      "Series resistances add directly; parallel resistances add by reciprocals: 1/R = 1/R1 + 1/R2 + …",
      "Thevenin's theorem replaces a network by an open-circuit voltage in series with an equivalent resistance; Norton's uses a short-circuit current in parallel.",
      "Superposition works for linear circuits with several independent sources; replace other sources by their internal resistance.",
      "Maximum power transfers to a load when load resistance equals source resistance (R_L = R_th).",
    ],
    tip: "Label node voltages and current directions before writing equations, and check signs in KVL around each loop.",
  },
  "ch1-ac-fundamentals": {
    summary:
      "AC fundamentals describe voltages and currents that change with time. They cover sine waves, phasors, impedance and power in AC circuits.",
    keyPoints: [
      "For a sine wave v = V_m sin(ωt), RMS value = V_m / √2 and average value over a full cycle is zero.",
      "Frequency f = 1/T and angular frequency ω = 2πf; reactance is X_L = ωL for an inductor and X_C = 1/(ωC) for a capacitor.",
      "Impedance Z = R + j(X_L − X_C); |Z| = √(R² + X²) and phase angle φ = tan⁻¹(X/R).",
      "In series RLC, resonance occurs when X_L = X_C, so f_r = 1 / (2π√(LC)) and impedance is minimum (equal to R).",
      "Power factor = cos φ = R/|Z|; true power = V_rms I_rms cos φ, reactive power = V_rms I_rms sin φ.",
      "Three-phase star: line voltage = √3 × phase voltage; line current = phase current. Delta: line voltage = phase voltage; line current = √3 × phase current.",
    ],
    tip: "Convert everything to phasor form and keep real and imaginary parts separate; draw a phasor diagram to check angles.",
  },
  "ch1-semiconductor-diodes": {
    summary:
      "Semiconductor diodes allow current mainly in one direction. They are built from p-n junctions and used for rectification, clipping, clamping and voltage regulation.",
    keyPoints: [
      "A p-n junction has a depletion region and a barrier potential of about 0.7 V for silicon and 0.3 V for germanium.",
      "Forward bias lowers the barrier and conducts; reverse bias widens the depletion region and blocks current, except for small leakage.",
      "Half-wave rectifier: output frequency equals input; average DC = V_m/π; ripple factor = 1.21.",
      "Full-wave centre-tap rectifier: average DC = 2V_m/π; ripple factor = 0.482; output frequency = 2f.",
      "Bridge rectifier uses four diodes and does not need a centre-tapped transformer; peak inverse voltage per diode is V_m.",
      "Zener diode works in reverse breakdown to give a stable reference voltage; LED emits light in forward bias.",
      "A capacitor filter reduces ripple; larger capacitance gives lower ripple.",
    ],
    tip: "Remember the formulas for average DC voltage and ripple factor for half-wave, full-wave and bridge rectifiers.",
  },
  "ch1-bjt-mosfet": {
    summary:
      "Bipolar junction transistors and MOSFETs are the main electronic switches and amplifiers. A small input signal controls a larger current in the output circuit.",
    keyPoints: [
      "BJT types: NPN and PNP; terminals are emitter, base and collector. It is a current-controlled device with β = I_C / I_B.",
      "BJT regions: cut-off (both junctions reverse), active (emitter-base forward, collector-base reverse) and saturation (both forward).",
      "Common configurations: common emitter gives voltage and current gain with 180° phase shift; common collector (emitter follower) gives high input impedance and voltage gain near 1.",
      "MOSFET types: enhancement and depletion, each in n-channel and p-channel forms; terminals are gate, drain and source.",
      "MOSFET is voltage-controlled; in saturation I_D = ½ k(V_GS − V_th)² and it has very high gate input resistance.",
      "Amplifier classes: Class A conducts for 360°, Class B for 180°, Class AB for slightly more than 180° and Class C for less than 180°.",
      "Thermal runaway and biasing stability are controlled with voltage-divider bias and emitter resistance.",
    ],
    tip: "Check which junction is forward or reverse biased to name the operating region, then apply the right current formula.",
  },
  "ch1-oscillators-amplifiers": {
    summary:
      "Oscillators generate AC signals without an input, and amplifiers increase signal strength. Both rely on feedback and biasing in transistor or op-amp circuits.",
    keyPoints: [
      "An oscillator needs positive feedback with loop gain of at least 1 and a phase shift around the loop of 0° or 360°.",
      "Barkhausen criterion: |Aβ| ≥ 1 and phase shift of Aβ = 0° or 360° at the oscillation frequency.",
      "RC phase-shift oscillator uses three RC sections for 180° phase shift plus a common-emitter amplifier for the other 180°; frequency f = 1 / (2πRC√6).",
      "Wien bridge oscillator uses a lead-lag network and gives low distortion; f = 1 / (2πRC).",
      "Hartley oscillator uses a tapped inductor and two capacitors; Colpitts uses a tapped capacitor and two inductors; crystal oscillators are the most stable.",
      "Amplifier gain in decibels: voltage gain (dB) = 20 log(V_out/V_in); power gain (dB) = 10 log(P_out/P_in).",
      "Negative feedback reduces gain but improves bandwidth, linearity, input impedance and stability; gain-bandwidth product stays nearly constant.",
    ],
    tip: "For oscillator frequency questions, identify the circuit type first, then use its formula from memory.",
  },
  "ch1-operational-amplifiers": {
    summary:
      "An operational amplifier is a high-gain differential amplifier used in many analog circuits. With negative feedback, its behaviour depends mainly on external components.",
    keyPoints: [
      "Ideal op-amp: infinite open-loop gain, infinite input impedance, zero output impedance and infinite bandwidth.",
      "With negative feedback, the two input terminals are at almost the same voltage (virtual short), and input current is almost zero.",
      "Inverting amplifier: gain = −R_f / R_in; non-inverting amplifier: gain = 1 + R_f / R_in.",
      "Voltage follower (buffer): gain = 1, high input impedance and low output impedance.",
      "Summing amplifier adds weighted inputs; difference amplifier subtracts two inputs with gain R_f / R_in when resistor ratios match.",
      "Integrator uses a capacitor in the feedback path; differentiator uses an input capacitor.",
      "Comparator works without feedback and outputs saturation voltage when V+ is above or below V−; slew rate limits how fast the output can change.",
    ],
    tip: "Write the virtual-short and zero-input-current conditions first; most op-amp questions then become simple circuit equations.",
  },

  /* Fundamentals — Digital Logic and Microprocessor */
  "ch2-number-systems-logic-gates": {
    summary:
      "Number systems and logic gates form the base of digital electronics. You must convert between bases and know the truth table of every basic gate.",
    keyPoints: [
      "Binary is base 2, octal base 8, decimal base 10 and hexadecimal base 16 (digits 0–9 and A–F).",
      "To convert binary to hex, group bits in fours from the right; to octal, group in threes.",
      "Signed numbers use sign-magnitude, 1's complement or 2's complement; 2's complement is standard in computers.",
      "Range of an n-bit 2's complement number is −2^(n−1) to +2^(n−1) − 1.",
      "Basic gates: AND (all 1s), OR (any 1), NOT (invert); NAND and NOR are universal gates.",
      "XOR outputs 1 when inputs differ; XNOR outputs 1 when inputs are the same.",
      "Binary codes: BCD uses 4 bits per decimal digit; Gray code changes one bit between adjacent values; ASCII has 7 bits.",
    ],
    tip: "Practise quick conversions and remember that 2's complement of a number is its 1's complement plus 1.",
  },
  "ch2-boolean-algebra-k-maps": {
    summary:
      "Boolean algebra simplifies logic expressions, and Karnaugh maps give a visual method for minimal expressions. Both reduce the number of gates in a circuit.",
    keyPoints: [
      "Basic laws: A + 0 = A, A · 1 = A, A + 1 = 1, A · 0 = 0, A + A = A, A · A = A and A + A' = 1.",
      "De Morgan's theorems: (A + B)' = A' · B' and (A · B)' = A' + B'.",
      "A canonical SOP expression is the sum of minterms where the output is 1.",
      "A K-map with n variables has 2^n cells arranged in Gray-code order (00, 01, 11, 10).",
      "Group 1s in powers of two (1, 2, 4, 8); larger groups give simpler terms, and groups can wrap around edges.",
      "Don't-care conditions can be treated as 0 or 1 to make larger groups and simpler expressions.",
      "NAND-only and NOR-only circuits can implement any Boolean function.",
    ],
    tip: "After grouping, cross-check your simplified expression against the truth table before picking an answer.",
  },
  "ch2-combinational-logic": {
    summary:
      "Combinational circuits produce outputs that depend only on present inputs. Common examples are adders, subtractors, multiplexers, demultiplexers, encoders and decoders.",
    keyPoints: [
      "Half adder: sum = A ⊕ B, carry = A · B; full adder adds three inputs and has carry = AB + BC + CA.",
      "A full adder can be built from two half adders and an OR gate; ripple carry delay grows with the number of bits.",
      "Multiplexer selects one of 2^n inputs with n select lines (4-to-1 needs 2 select lines).",
      "Demultiplexer sends one input to one of 2^n outputs; decoder turns n input bits into 2^n output lines.",
      "Comparator compares two binary numbers and outputs A > B, A = B and A < B.",
      "Parity generator adds a parity bit so the total number of 1s is even or odd; parity checker detects single-bit errors.",
      "Propagation delay and hazards depend on gate delays; a look-ahead carry adder reduces delay.",
    ],
    tip: "Write the truth table first, then use K-maps for the output expressions; remember that a subtractor needs a borrow, not a carry.",
  },
  "ch2-sequential-logic": {
    summary:
      "Sequential circuits have memory, so their output depends on present inputs and past states. Flip-flops store bits and are the building blocks of counters, registers and state machines.",
    keyPoints: [
      "A latch is level-sensitive; a flip-flop changes state only at a clock edge (positive or negative).",
      "SR flip-flop has a forbidden state (S = R = 1); JK removes it by toggling when J = K = 1.",
      "D flip-flop stores the input (Q next = D); T flip-flop toggles when T = 1.",
      "Characteristic equation of JK: Q_next = JQ' + K'Q; characteristic table is the short form to remember.",
      "A modulo-N counter counts N states; an n-bit binary counter counts 2^n states, and a ring counter has n states for n flip-flops.",
      "A shift register moves data one stage per clock; serial-in parallel-out and parallel-in serial-out convert data formats.",
      "Mealy machine output depends on state and input; Moore machine output depends only on state.",
    ],
    tip: "Draw the state table and state diagram before choosing flip-flop inputs; check whether the circuit is synchronous or asynchronous.",
  },
  "ch2-microprocessor-architecture": {
    summary:
      "A microprocessor is a CPU on a single chip. It fetches instructions, decodes them and executes them using registers, an ALU and buses.",
    keyPoints: [
      "Key parts: ALU, general-purpose registers, program counter (PC), stack pointer (SP), instruction register (IR), instruction decoder and timing unit.",
      "Instruction cycle: fetch, decode, execute (and sometimes memory read/write), repeated for each instruction.",
      "The 8085 is an 8-bit microprocessor with a 16-bit address bus (64 KB memory) and an 8-bit data bus; it has registers A, B, C, D, E, H, L.",
      "Address/data bus multiplexing: AD0–AD7 carry the low address and data; ALE latches the address.",
      "Flags in 8085: sign, zero, auxiliary carry, parity and carry; the stack uses LIFO order.",
      "Interrupts in 8085: TRAP (non-maskable), RST7.5, RST6.5, RST5.5, INTR; TRAP has the highest priority.",
      "Instruction types: data transfer, arithmetic, logical, branching and machine control; T-states give instruction timing.",
    ],
    tip: "Learn the 8085 register set, bus widths and interrupt priorities well, and trace short assembly sequences by hand.",
  },
  "ch2-interrupts-dma": {
    summary:
      "Interrupts let external devices request CPU service, and Direct Memory Access (DMA) transfers data without the CPU copying each byte. Both improve I/O speed and CPU use.",
    keyPoints: [
      "A maskable interrupt can be disabled by the CPU; a non-maskable interrupt (NMI) cannot.",
      "When an interrupt occurs, the CPU saves the return address on the stack, jumps to the interrupt service routine (ISR) and restores state on return.",
      "Hardware interrupts come from pins; software interrupts come from instructions (for example INT n in 8086).",
      "Interrupt priority decides which request is served first when several devices ask at the same time.",
      "Polling checks devices one by one in a loop; it is simple but wastes CPU time.",
      "DMA uses a DMA controller to move blocks of data directly between memory and I/O; the CPU sets the address and count, then receives a DMA request/acknowledge handshake.",
      "After a DMA transfer, the CPU may be held off the bus (cycle stealing or burst mode).",
    ],
    tip: "Compare polling, interrupt-driven I/O and DMA by CPU involvement and speed, and remember what is saved on the stack.",
  },

  /* Computer Engineering Practice — Programming Language */
  "ch3-c-programming-basics": {
    summary:
      "C is a procedural language with a small set of keywords and direct access to memory. Its basics include data types, operators, control statements, functions and arrays.",
    keyPoints: [
      "Basic types: char (usually 1 byte), int (usually 4 bytes), float (4 bytes), double (8 bytes) and void.",
      "Operators: arithmetic, relational, logical, bitwise (& | ^ ~ << >>), assignment and ternary; precedence decides evaluation order.",
      "Control: if–else, switch–case, for, while and do–while; do–while runs at least once.",
      "Arrays store elements in contiguous memory; index starts at 0, and the name is a pointer to the first element.",
      "Functions pass arguments by value; use pointers to modify the caller's variable.",
      "Strings are arrays of char ending with the null character '\\0'; common functions are strlen, strcpy and strcmp.",
      "Compile flow: preprocessor, compiler, assembler and linker produce an executable.",
    ],
    tip: "Trace loops with a small table of variable values, and watch for off-by-one errors in array bounds.",
  },
  "ch3-c-pointers-structures-files": {
    summary:
      "Pointers store memory addresses, structures group related data and file functions give persistent storage. These features make C powerful but need careful memory handling.",
    keyPoints: [
      "A pointer declaration int *p stores an address; & gives an address and * dereferences it.",
      "Pointer arithmetic moves in units of the pointed type; an array name decays to a pointer to its first element.",
      "Dynamic memory uses malloc, calloc, realloc and free from stdlib.h; forgetting free causes a memory leak.",
      "A structure is declared with struct and its members are accessed by dot (.) for objects or arrow (->) for pointers.",
      "A union shares one memory area among its members; a typedef creates a new type name.",
      "Files are handled with FILE *fp = fopen(name, mode); modes include r, w, a, r+, w+; fprintf/fscanf or fread/fwrite do I/O.",
      "Close files with fclose; check for NULL after fopen, malloc and in linked-list code.",
    ],
    tip: "Draw boxes and arrows for pointer questions; many errors come from confusing the pointer value with the pointed value.",
  },
  "ch3-cpp-classes-objects": {
    summary:
      "C++ supports object-oriented programming through classes and objects. A class combines data and functions and hides details from outside code.",
    keyPoints: [
      "A class has members under public, private and protected access; private members are accessible only inside the class.",
      "A constructor has the same name as the class, has no return type and runs when an object is created; a destructor starts with ~ and runs when the object ends.",
      "A member function can be defined inside the class or outside using the scope-resolution operator (::).",
      "The this pointer points to the current object and is used when parameter names match member names.",
      "A friend function or class can access private members; static data members belong to the class, not to each object.",
      "Constructors can be overloaded; a copy constructor initializes an object from another object of the same class.",
      "Objects can be created on the stack or with new and destroyed with delete; new calls the constructor, delete calls the destructor.",
    ],
    tip: "Know the order of execution: base constructor, member constructors, class constructor body, then destructors in reverse order.",
  },
  "ch3-cpp-inheritance-polymorphism": {
    summary:
      "Inheritance lets a class reuse and extend another class, and polymorphism lets the same call work for different types. Together they support code reuse and flexible designs.",
    keyPoints: [
      "Inheritance types: public (is-a), protected and private; public inheritance preserves base access levels.",
      "Access in derived class: public members stay public, protected stay protected, private are not directly accessible.",
      "A virtual function is resolved at run time through a base-class pointer or reference; mark the base destructor virtual.",
      "Function overloading is compile-time polymorphism; function overriding with virtual functions is run-time polymorphism.",
      "An abstract class has at least one pure virtual function (virtual void f() = 0) and cannot be instantiated.",
      "Multiple inheritance can cause ambiguity; virtual base classes solve the diamond problem.",
      "An object can be sliced when passed by value to a function taking a base class; pass by reference or pointer instead.",
    ],
    tip: "For output questions, check whether the function is virtual and whether the call is through a pointer or reference.",
  },
  "ch3-cpp-operator-overloading": {
    summary:
      "Operator overloading gives a new meaning to an existing operator for a user-defined type. Type conversion functions and conversion constructors change values between types.",
    keyPoints: [
      "Syntax: returnType operator op(parameters); at least one operand must be a user-defined type.",
      "Operators that cannot be overloaded: . :: ?: sizeof and the member selection operators.",
      "As a member function, a binary operator takes one parameter (the left operand is the object).",
      "As a friend function, a binary operator takes two parameters, which allows conversions on the left operand.",
      "Prefix ++ is overloaded with no argument; postfix ++ takes an int dummy argument.",
      "A conversion constructor takes one argument and converts another type to the class type; a conversion operator converts the class to another type.",
      "Copy assignment operator= should handle self-assignment and release old resources.",
    ],
    tip: "Remember which operators must be member functions (=, [], (), ->) and that friend functions allow both sides to convert.",
  },
  "ch3-cpp-templates-exceptions": {
    summary:
      "Templates let you write generic functions and classes that work with many types. Exceptions give a clean way to handle errors without returning error codes everywhere.",
    keyPoints: [
      "A function template starts with template <typename T> and the compiler creates a version for each type used.",
      "A class template defines a family of classes; you supply the type when creating an object, such as vector<int>.",
      "Template specialization provides a special implementation for a particular type.",
      "Exception handling uses try, throw and catch; the thrown value's type selects the matching catch block.",
      "Stack unwinding destroys local objects as the exception moves up to a handler.",
      "Catch by reference (catch (const std::exception& e)) to avoid slicing and support polymorphism.",
      "If no handler matches, std::terminate is called; use noexcept to declare that a function should not throw.",
    ],
    tip: "Trace which catch block matches when several handlers exist, and remember the order from specific to general.",
  },

  /* Computer Engineering Practice — Computer Organization */
  "ch4-control-unit-cpu": {
    summary:
      "The control unit directs the CPU by generating control signals for each instruction, while the CPU executes arithmetic and logic operations. Their design decides the instruction set and speed of the processor.",
    keyPoints: [
      "Hardwired control uses logic gates and a decoder; microprogrammed control uses a control memory and microinstructions.",
      "The instruction cycle is fetch, decode, execute, with an indirect cycle when the operand address is fetched from memory.",
      "Register transfer notation describes data movement, for example MAR ← PC, MBR ← M[MAR].",
      "Common register types: general-purpose, address, status/flag, stack pointer and program counter.",
      "Addressing modes: immediate, direct, indirect, register, indexed, base-register and relative.",
      "A computer can use a stack, accumulator or general-register (load/store) architecture; RISC favours load/store.",
      "Instruction pipeline stages are fetch, decode, execute, memory and write-back; pipeline hazards limit speedup.",
    ],
    tip: "Match each phase of the instruction cycle to the registers and buses used; draw a simple datapath for clarity.",
  },
  "ch4-computer-arithmetic-memory": {
    summary:
      "Computer arithmetic covers how numbers are stored and calculated in binary, and the memory system covers how instructions and data are kept close to the CPU.",
    keyPoints: [
      "2's complement addition and subtraction use the same adder circuit; overflow occurs when the carry into and out of the sign bit differ.",
      "Booth's algorithm multiplies signed numbers using recoded bits; restoring and non-restoring division produce quotient and remainder.",
      "Floating-point numbers use sign, exponent and mantissa; IEEE 754 single precision has 1 sign, 8 exponent and 23 mantissa bits.",
      "The memory hierarchy is registers, cache, main memory and secondary storage; cache stores recently used blocks.",
      "Cache mapping: direct, fully associative and set-associative; write-through writes to both cache and memory, write-back writes later.",
      "Cache performance depends on hit ratio: average access time = hit time + miss rate × miss penalty.",
      "Virtual memory uses pages and a page table; a TLB caches page-table entries and a page fault loads a missing page.",
    ],
    tip: "For cache and pipeline problems, list given values in a table and use the average-access-time formula carefully.",
  },
  "ch4-io-organization-multiprocessors": {
    summary:
      "I/O organization explains how the CPU talks to devices, and multiprocessors use several CPUs to share work and memory. Both depend on buses, arbitration and memory consistency.",
    keyPoints: [
      "I/O techniques: programmed polling, interrupt-driven I/O and direct memory access (DMA).",
      "An I/O interface contains data, status and control registers, plus address decoding logic.",
      "Buses carry address, data and control signals; bus arbitration chooses which master uses the bus.",
      "Synchronous buses use a common clock; asynchronous buses use handshake signals.",
      "Multiprocessor types: symmetric multiprocessing (SMP, shared memory) and distributed memory with message passing.",
      "Cache coherence is kept with snooping protocols (MSI, MESI) or directory protocols.",
      "Amdahl's law limits speedup: speedup = 1 / ((1 − p) + p/n), where p is the parallel fraction.",
    ],
    tip: "Remember the difference between shared-memory and message-passing models, and know one cache coherence condition.",
  },
  "ch4-embedded-system-design": {
    summary:
      "Embedded systems combine hardware and software to perform a dedicated task inside a larger product. Design focuses on real-time behaviour, cost, power and reliability.",
    keyPoints: [
      "An embedded system has a microcontroller or processor, memory, input/output interfaces and dedicated software.",
      "Microcontrollers include CPU, RAM, ROM and peripherals on one chip; common families are 8051, AVR, PIC and ARM Cortex-M.",
      "Design phases: specification, hardware/software partitioning, architecture, implementation, integration and testing.",
      "Sensors connect through analog or digital interfaces such as ADC, GPIO, SPI, I2C and UART.",
      "Watchdog timers reset the system if software stops responding; interrupts handle time-critical events.",
      "Development uses cross-compilers, in-circuit emulators and simulators; debugging uses JTAG or serial output.",
      "Power and cost constraints often decide the choice of processor, clock speed and memory size.",
    ],
    tip: "Think about the product goal first, then pick the hardware and software parts that meet timing and cost limits.",
  },
  "ch4-real-time-operating-systems": {
    summary:
      "A real-time operating system (RTOS) runs tasks that must finish within strict time limits. It schedules tasks by priority and keeps response time predictable.",
    keyPoints: [
      "Hard real-time systems must meet deadlines every time; soft real-time systems may miss a deadline without failure.",
      "An RTOS kernel provides multitasking, scheduling, inter-task communication, timers and memory management.",
      "Common scheduling: preemptive priority, rate-monotonic (shorter period = higher priority) and earliest-deadline-first (EDF).",
      "Tasks communicate with queues, semaphores, mutexes and message mailboxes; priority inversion occurs when a low-priority task blocks a high-priority one, and priority inheritance fixes it.",
      "A deterministic system has bounded, predictable interrupt latency and context-switch time.",
      "RTOS examples include FreeRTOS, VxWorks and QNX; typical design uses periodic tasks with deadlines.",
      "Watchdog timers, error logging and safe states improve reliability in embedded control.",
    ],
    tip: "Decide whether the deadline is hard or soft, then check whether the scheduling rule can guarantee it.",
  },
  "ch4-vhdl-ic-technology": {
    summary:
      "VHDL is a hardware description language used to design digital circuits, and IC technology covers how chips are fabricated. Together they connect logic design to real silicon.",
    keyPoints: [
      "VHDL uses entity to define inputs and outputs and architecture to describe behaviour or structure.",
      "Data types include std_logic, std_logic_vector, integer and boolean; std_logic has values 0, 1, Z (high impedance) and X (unknown).",
      "Design styles: behavioural (process and sequential statements), dataflow (concurrent signal assignments) and structural (component instantiations).",
      "Sequential logic in VHDL uses a process with a clock edge: if rising_edge(clk) then …",
      "Concurrent statements run in parallel; statements inside a process run in order.",
      "ASIC flow: specification, RTL design, simulation, synthesis, place and route, timing verification and fabrication.",
      "FPGA uses configurable logic blocks; CMOS technology uses p-type and n-type MOSFETs for low static power.",
      "Scaling (Moore's law) increases transistor count but brings leakage, heat and interconnect delay problems.",
    ],
    tip: "Check whether the code describes combinational or sequential logic by looking for a clock edge and a process.",
  },

  /* Computer Engineering Practice — Computer Networks */
  "ch5-network-models-physical-layer": {
    summary:
      "Network models organize communication into layers, and the physical layer carries bits over a medium. The OSI model has seven layers, while TCP/IP uses four or five.",
    keyPoints: [
      "OSI layers from bottom: physical, data link, network, transport, session, presentation and application.",
      "TCP/IP layers: network access, internet, transport and application; the five-layer model adds physical.",
      "Physical layer deals with bits, voltage levels, data rate, bit synchronization, line coding and transmission media.",
      "Guided media: twisted pair, coaxial and fibre optic; unguided media: radio, microwave, infrared and satellite.",
      "Bandwidth is a range of frequencies; data rate is bits per second; latency is delay and throughput is actual rate.",
      "Nyquist bit rate = 2B log2 L; Shannon capacity = B log2 (1 + SNR).",
      "Switching types: circuit, message and packet switching; packet switching is used on the Internet.",
    ],
    tip: "Map each OSI layer to one device or protocol, and practise the Nyquist and Shannon formulas.",
  },
  "ch5-data-link-layer": {
    summary:
      "The data link layer moves frames between adjacent nodes. It handles framing, addressing, error control, flow control and access to the shared medium.",
    keyPoints: [
      "Framing methods: character count, byte stuffing, bit stuffing and physical-layer coding.",
      "MAC addresses are 48 bits; ARP resolves an IP address to a MAC address on a local network.",
      "Error detection uses parity, checksum and CRC; CRC uses modulo-2 division with a generator polynomial.",
      "Error control protocols: stop-and-wait, Go-Back-N and Selective Repeat; ARQ retransmits lost or damaged frames.",
      "Flow control keeps the sender from overwhelming the receiver; sliding window controls how many frames can be in flight.",
      "Multiple access protocols: ALOHA, CSMA, CSMA/CD (Ethernet) and CSMA/CA (wireless).",
      "Ethernet frame has preamble, destination, source, type/length, data and FCS; switches learn MAC addresses and forward frames.",
    ],
    tip: "Know the difference between error detection and correction, and remember that CSMA/CD listens while sending.",
  },
  "ch5-network-layer-routing": {
    summary:
      "The network layer delivers packets across networks using logical addressing and routing. It finds a path from source to destination and forwards each packet hop by hop.",
    keyPoints: [
      "IPv4 addresses are 32 bits; classes A, B and C differ in network bits; CIDR notation uses prefix length such as /24.",
      "Subnetting borrows host bits for subnets; the subnet mask separates the network part from the host part.",
      "IPv6 addresses are 128 bits written in hexadecimal and shortened with ::; it removes the need for NAT.",
      "Routing algorithms: distance vector (RIP, Bellman–Ford) and link state (OSPF, Dijkstra).",
      "BGP is the path-vector protocol used between autonomous systems on the Internet.",
      "Devices: a router works at layer 3, a switch at layer 2, and a gateway connects different networks.",
      "NAT translates private addresses to public addresses; DHCP assigns IP addresses automatically.",
    ],
    tip: "Practise subnetting with one address: find network ID, broadcast and host range using the magic-number method.",
  },
  "ch5-transport-layer": {
    summary:
      "The transport layer provides end-to-end delivery between processes. TCP is connection-oriented and reliable, while UDP is connectionless and fast.",
    keyPoints: [
      "TCP connection setup uses a three-way handshake (SYN, SYN-ACK, ACK); closing uses FIN/ACK exchanges.",
      "TCP includes sequence numbers, acknowledgements, retransmission, flow control and congestion control.",
      "TCP header fields: source port, destination port, sequence number, acknowledgement number, flags, window and checksum.",
      "UDP header has only source port, destination port, length and checksum; it has no connection or retransmission.",
      "Port numbers identify processes: well-known ports are 0–1023, registered ports 1024–49151 and dynamic ports 49152–65535.",
      "Flow control uses a sliding window; congestion control uses slow start, congestion avoidance, fast retransmit and fast recovery.",
      "Socket = IP address + port number; a connection is identified by four values: source IP, source port, destination IP and destination port.",
    ],
    tip: "Compare TCP and UDP in a table (connection, reliability, ordering, speed, header size) and learn common port numbers.",
  },
  "ch5-application-layer": {
    summary:
      "The application layer provides network services directly to users and programs. It includes web, mail, file transfer, name resolution and remote access protocols.",
    keyPoints: [
      "HTTP is a stateless request–response protocol; HTTPS adds TLS encryption. Methods include GET, POST, PUT and DELETE; common status codes are 200, 301, 404 and 500.",
      "DNS translates domain names to IP addresses using a hierarchical system of root, TLD, authoritative and local resolvers; it uses port 53.",
      "SMTP sends mail, POP3 and IMAP retrieve it; IMAP keeps messages on the server and supports folders.",
      "FTP uses ports 20 and 21; SFTP runs over SSH on port 22 for secure file transfer.",
      "DHCP assigns IP addresses, subnet masks, gateway and DNS servers using the DORA exchange.",
      "SNMP manages network devices; Telnet and SSH provide remote login, with SSH encrypted.",
      "Peer-to-peer and client–server are the two main application architectures.",
    ],
    tip: "Link each protocol to its port and purpose, and remember which protocols are secure and which are not.",
  },
  "ch5-network-security-cryptography": {
    summary:
      "Network security protects data and systems from attacks using cryptography, authentication and secure protocols. Cryptography hides information and verifies that it is unchanged and comes from the right sender.",
    keyPoints: [
      "Symmetric encryption uses one shared key (AES, DES); asymmetric encryption uses a public and a private key (RSA, ECC).",
      "Hashing gives a fixed-length digest and is one-way (MD5, SHA-256); it is used for integrity and passwords with salt.",
      "Digital signature = hash encrypted with the sender's private key; it gives authentication, integrity and non-repudiation.",
      "TLS/HTTPS provides secure web traffic with certificates from a certificate authority and a handshake to agree on session keys.",
      "Attack types: sniffing, spoofing, man-in-the-middle, denial of service, SQL injection and phishing.",
      "A firewall filters traffic by rules; an IDS detects suspicious activity and an IPS blocks it.",
      "Authentication factors: something you know, something you have and something you are; multi-factor authentication combines them.",
      "Public-key infrastructure (PKI) manages keys and digital certificates.",
    ],
    tip: "Know which key is used for each job: public key to encrypt or verify, private key to decrypt or sign.",
  },
};
