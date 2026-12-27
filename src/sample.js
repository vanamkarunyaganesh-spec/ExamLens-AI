// Original illustrative questions, not past university exams.
const topics = [
  [
    "Karnaugh maps",
    [
      [
        "Simplify F(A,B,C) = Σm(1,3,5,7) using a Karnaugh map.",
        "All four minterms have C = 1. A and B vary within the group, so F = C.",
      ],
      [
        "Explain how to group adjacent cells in a K-map.",
        "Group adjacent 1s in powers of two. The edges wrap around. Use the largest valid groups, then keep only the variables that remain constant.",
      ],
      [
        "What is a don’t-care condition in a Karnaugh map?",
        "It is an unused input combination. Treat it as 0 or 1, whichever gives the simpler expression.",
      ],
      [
        "Simplify F(A,B,C) = Σm(1,3,5,7) using a K-map.",
        "The odd minterms share C = 1. The four-cell group eliminates A and B, leaving F = C.",
      ],
      [
        "Use a K-map to minimize F(A,B) = Σm(2,3).",
        "Cells 10 and 11 share A = 1. Combining them removes B, giving F = A.",
      ],
    ],
  ],
  [
    "Flip-flops",
    [
      [
        "Describe the operation of a JK flip-flop.",
        "For JK inputs 00, 01, 10 and 11, the next state respectively holds, resets, sets and toggles on the active clock edge.",
      ],
      [
        "Explain the working of a JK flip-flop.",
        "At the triggering edge, 00 holds the state, 01 resets it, 10 sets it and 11 toggles it.",
      ],
      [
        "How does a D flip-flop store a bit?",
        "It samples D on the active clock edge and holds that value at Q until the next active edge.",
      ],
      [
        "Write the characteristic equation of a T flip-flop.",
        "Q(next) = T XOR Q. If T is low the state holds, otherwise it toggles.",
      ],
    ],
  ],
  [
    "Multiplexers",
    [
      [
        "How many select lines does an 8-to-1 multiplexer need?",
        "Three select lines give 2³ = 8 binary combinations.",
      ],
      [
        "Design a 2-to-1 multiplexer using gates.",
        "Invert S and form the two products I0 AND NOT S and I1 AND S. OR these products to get the output.",
      ],
      [
        "Explain the operation of a 4-to-1 multiplexer.",
        "Two selection bits route one of four inputs to one output. 00 selects I0, 01 selects I1, 10 selects I2 and 11 selects I3.",
      ],
      [
        "How many selection bits are required for an 8:1 MUX?",
        "Three. In general an N-input multiplexer needs ceil(log₂ N) select lines.",
      ],
    ],
  ],
  [
    "Shift registers",
    [
      [
        "Explain a serial-in parallel-out shift register.",
        "A bit enters on each clock edge. After N edges, all N stored bits can be read simultaneously at the outputs.",
      ],
      [
        "What is a bidirectional shift register?",
        "It can move stored data either left or right on clock edges. A control signal selects the direction.",
      ],
      [
        "List two applications of shift registers.",
        "Serial-to-parallel conversion and clocked data delay are two applications.",
      ],
    ],
  ],
  [
    "Logic gates",
    [
      [
        "Why is NAND a universal logic gate?",
        "NAND can implement NOT by tying the inputs together. Invert a NAND output for AND. NAND two inverted inputs for OR.",
      ],
      [
        "Write the truth table of an XOR gate.",
        "For inputs 00, 01, 10, 11 the outputs are 0, 1, 1, 0. XOR is high when the inputs differ.",
      ],
    ],
  ],
  [
    "Binary counters",
    [
      [
        "How many flip-flops are needed for a modulo-10 binary counter?",
        "Four. Three bits represent only eight states, while four bits cover sixteen states. Reset after the tenth state.",
      ],
      [
        "Compare synchronous and asynchronous counters.",
        "A synchronous counter clocks all stages together. A ripple counter clocks each stage from the preceding stage, so delays accumulate.",
      ],
    ],
  ],
];
export const demo = {
  name: "Digital Electronics",
  sample: true,
  engine: "Curated example",
  files: [2021, 2022, 2023, 2024, 2025].map((y) => y + ".pdf"),
  groups: topics.map(([name, qs], i) => ({
    name,
    items: qs.map(([text, answer], j) => ({
      text,
      answer,
      paper: (j + i) % 5,
      page: 1,
      marks: [10, 8, 6, 5, 4, 3][i],
      repeat:
        (i === 0 && [0, 3].includes(j)) ||
        ([1, 2].includes(i) && [0, i === 1 ? 1 : 3].includes(j)),
    })),
  })),
};
