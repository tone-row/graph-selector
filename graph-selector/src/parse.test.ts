import { describe, expect, test } from "vitest";
import { parse } from "./parse";
import { stringify } from "./stringify";

describe("parse", () => {
  test("it returns nodes and edges", () => {
    const result = parse(`a\n  b`);
    expect(result).toHaveProperty("nodes");
    expect(result).toHaveProperty("edges");
  });

  /* Nodes */
  test("nodes have label", () => {
    const result = parse(`a\nb`);
    expect(result.nodes[0]?.data.label).toEqual("a");
    expect(result.nodes[1]?.data.label).toEqual("b");
  });

  test("nodes have line number", () => {
    const result = parse(`a\nb`);
    expect(result.nodes[0]?.parser?.lineNumber).toEqual(1);
    expect(result.nodes[1]?.parser?.lineNumber).toEqual(2);
  });

  test("nodes have unique IDs", () => {
    const result = parse(`a\na`);
    expect(result.nodes[0]?.data.id).toEqual("n1");
    expect(result.nodes[1]?.data.id).toEqual("n2");
  });

  test("allow custom ID", () => {
    const result = parse(`a #x\n  b #y`);
    expect(result.nodes[0]?.data.id).toEqual("x");
    expect(result.nodes[1]?.data.id).toEqual("y");
  });

  test("custom id not included in label", () => {
    const result = parse(`a #x`);
    expect(result.nodes[0]?.data.id).toEqual("x");
    expect(result.nodes[0]?.data.label).toEqual("a");
  });

  test("allow percentages in label attribute", () => {
    const result = parse(`5%`);
    expect(result.nodes[0]?.data.label).toEqual("5%");
  });

  test("can read classes without id", () => {
    const result = parse(`a .class1.class2`);
    expect(result.nodes[0]?.data.classes).toEqual(".class1.class2");
    expect(result.nodes[0]?.data.label).toEqual("a");
  });

  test("can read classes with id", () => {
    const result = parse(`a #x.class1.class2`);
    expect(result.nodes[0]?.data.id).toEqual("x");
    expect(result.nodes[0]?.data.classes).toEqual(".class1.class2");
    expect(result.nodes[0]?.data.label).toEqual("a");
  });

  test("creates edge with indentation", () => {
    const result = parse(`a\n  b`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges.length).toEqual(1);
  });

  test("create edge with label", () => {
    const result = parse(`a\n  b: c`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges[0]?.data.label).toEqual("b");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse id, classes when edge label", () => {
    const result = parse(`a\n  b: c #x.class1.class2`);
    const edge = result.edges[0];
    const node = result.nodes[1];
    if (!edge || !node) {
      throw new Error("Expected edge and node to be defined");
    }
    expect(edge.source).toEqual("n1");
    expect(edge.target).toEqual("x");
    expect(edge.data.label).toEqual("b");
    expect(edge.data.id).toEqual("n1-x-1");
    expect(node.data.id).toEqual("x");
    expect(node.data.classes).toEqual(".class1.class2");
  });

  test("should preserve spaces in labels", () => {
    let result = parse(`a long label #b`);
    const node = result.nodes[0];
    if (!node) {
      throw new Error("Expected node to be defined");
    }
    expect(node.data.label).toEqual("a long label");

    result = parse(`another one`);
    const node2 = result.nodes[0];
    if (!node2) {
      throw new Error("Expected node to be defined");
    }
    expect(node2.data.label).toEqual("another one");
  });

  test("should parse attributes w/o quotes", () => {
    const result = parse(`[d=e][f=a] c`);
    expect(result.nodes[0]?.data.d).toEqual("e");
    expect(result.nodes[0]?.data.f).toEqual("a");
  });

  test("can parse all node qualities", () => {
    expect(parse(`c #long-id.class1.class2[d=e][f=a]`).nodes[0]).toEqual({
      data: {
        classes: ".class1.class2",
        d: "e",
        f: "a",
        id: "long-id",
        label: "c",
      },
      parser: {
        lineNumber: 1,
      },
    });
  });

  test("should create node with only data", () => {
    const result = parse(`[d=e]\n[f=a]`);
    expect(result.nodes.length).toEqual(2);
  });

  test("should create node with label in attribute", () => {
    const result = parse(`[label=a]`);
    expect(result.nodes[0]?.data.label).toEqual("a");
  });

  test("allows newline in raw label", () => {
    const result = parse(`a\\nb`);
    expect(result.nodes[0]?.data.label).toEqual("a\nb");
  });

  test("should allow newline in label attribute", () => {
    const result = parse(`[label="a\\nb"]`);
    expect(result.nodes[0]?.data.label).toEqual("a\nb");
  });

  test("should allow escaped parentheses in label attribute", () => {
    const result = parse(`Hello\\(World\\)`);
    expect(result.nodes[0]?.data.label).toEqual("Hello(World)");
  });

  test("allow escaped brackets in label attribute", () => {
    const result = parse(`Hello\\[World\\]`);
    expect(result.nodes[0]?.data.label).toEqual("Hello[World]");
  });

  test("allow escaped curly braces in label attribute", () => {
    const result = parse(`Hello\\{World\\}`);
    expect(result.nodes[0]?.data.label).toEqual("Hello{World}");
  });

  test("preserves URLs in labels", () => {
    const result = parse(`Check out http://example.com and https://test.com`);
    expect(result.nodes[0]?.data.label).toEqual(
      "Check out http://example.com and https://test.com",
    );
  });

  test("allow apostrophe in quoted attribute", () => {
    const result = parse(`[attr="Hello's World"]`);
    expect(result.nodes[0]?.data.attr).toEqual("Hello's World");
  });

  /* Pointers */
  test("can parse pointer to label", () => {
    const result = parse(`a\n  (a)`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n1");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse pointer to id", () => {
    const result = parse(`b #b\na\n  (#b)`);
    expect(result.edges[0]?.source).toEqual("n2");
    expect(result.edges[0]?.target).toEqual("b");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse pointer to class", () => {
    const result = parse(`c .c\na\n  (.c)`);
    expect(result.edges[0]?.source).toEqual("n2");
    expect(result.edges[0]?.target).toEqual("n1");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse source pointer to raw node", () => {
    const result = parse(`a\n(a)\n  c`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n3");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse source pointer to id", () => {
    const result = parse(`a\n(a)\n  #myid c`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("myid");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse source pointer to class", () => {
    const result = parse(`a\nsome color .red\n(a)\n  (.red)`);
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges.length).toEqual(1);
  });

  test("can parse source pointer when using id", () => {
    const result = parse(`(#a)\n  c\na #a`);
    expect(result.edges[0]?.source).toEqual("a");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges.length).toEqual(1);
  });

  test("gets the right number of nodes", () => {
    const result = parse(`a\ne\n\t(a)\n\t(e)`);
    expect(result.nodes.length).toEqual(2);
  });

  test("should work with chinese colon and parentheses", () => {
    const result = parse(`中文\n to： （中文）`);
    expect(result.edges).toEqual([
      {
        source: "n1",
        target: "n1",
        data: {
          classes: "",
          id: "n1-n1-1",
          label: "to",
        },
        parser: {
          lineNumber: 2,
        },
      },
    ]);
    expect(result.nodes).toEqual([
      {
        data: {
          classes: "",
          id: "n1",
          label: "中文",
        },
        parser: {
          lineNumber: 1,
        },
      },
    ]);
  });

  test("Should work with chinese edge label and colon", () => {
    const result = parse(`之前什么都没有做盒子\n\t它应该可以工作：但是有一个错误🐛`);
    expect(result.edges).toEqual([
      {
        source: "n1",
        target: "n2",
        data: {
          classes: "",
          id: "n1-n2-1",
          label: "它应该可以工作",
        },
        parser: {
          lineNumber: 2,
        },
      },
    ]);
    expect(result.nodes[1]).toEqual({
      data: {
        classes: "",
        id: "n2",
        label: "但是有一个错误🐛",
      },
      parser: {
        lineNumber: 2,
      },
    });
  });

  test("works with two-letter label pointer", () => {
    const result = parse(`bb\nc\n\t(bb)`);
    expect(result.edges.length).toEqual(1);
  });

  test("can parse node with url in attribute", () => {
    expect(parse(`[url="http://www.google.com"]`).nodes[0]?.data.url).toEqual(
      "http:\\/\\/www.google.com",
    );
  });

  /* Edges */

  test("gets correct line number for edges", () => {
    const result = parse(`#a[size=4] label a
#b[size=3] label b
#c[size=5] label c
#d[size=2] label d

(#a)
  (#c)
  (#d)
(#b)
  (#d)
`);
    expect(result.edges[0]?.parser?.lineNumber).toEqual(7);
    expect(result.edges[1]?.parser?.lineNumber).toEqual(8);
    expect(result.edges[2]?.parser?.lineNumber).toEqual(10);
  });

  test("get correct edge label", () => {
    const result = parse(`a\nb\n\ttest: (a)`);
    expect(result.edges[0]?.data.label).toEqual("test");
  });

  test("allow dashes and numbers in classes and ids", () => {
    const result = parse(`#a-1.class-1.class-2[d=e][f=a] c`);
    expect(result.nodes[0]?.data.id).toEqual("a-1");
    expect(result.nodes[0]?.data.classes).toEqual(".class-1.class-2");
  });

  test("parse edge data", () => {
    const result = parse(`a\n  #x.fun.fun-2[att=15] still the label: b`);
    expect(result.edges[0]?.data.id).toEqual("x");
    expect(result.edges[0]?.source).toEqual("n1");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges[0]?.data.att).toEqual(15);
    expect(result.edges[0]?.data.classes).toEqual(".fun.fun-2");
    expect(result.edges[0]?.data.label).toEqual("still the label");
    expect(result.edges[0]?.data.id).toEqual("x");
  });

  test("self edge has id", () => {
    const result = parse(`#b longer label text\n\t#xxx edge label: (#b)`);

    expect(result.edges[0]?.data.id).toEqual("xxx");
  });

  test("shouldn't create node for empty line", () => {
    const result = parse(`
    `);
    expect(result.nodes.length).toEqual(0);
  });

  test("should allow edge to edge", () => {
    const result = parse(`a
  #c : cool

to edge
  (#c)`);
    expect(result.edges.length).toEqual(2);
    expect(result.edges[1]?.target).toEqual("c");
  });

  test("unresolved edges also have unique edge ids", () => {
    const input = `a\n b\n(a)\n (b)\n(a)\n (b)`;
    expect(() => parse(input)).not.toThrow();
    const result = parse(input);
    expect(result.edges[0]?.data.id).toEqual("n1-n2-1");
    expect(result.edges[1]?.data.id).toEqual("n1-n2-2");
    expect(result.edges[2]?.data.id).toEqual("n1-n2-3");
  });

  test("should auto-increment edge ids", () => {
    const result = parse(`a\n  (b)\n  (b)\n  b`);
    expect(result.edges[0]?.data.id).toEqual("n1-n4-1");
    expect(result.edges[1]?.data.id).toEqual("n1-n4-2");
    expect(result.edges[2]?.data.id).toEqual("n1-n4-3");
  });

  test("should find edges created later by label", () => {
    const result = parse(`
a
  (b)
  (c)
b
c`);
    expect(result.edges[0]?.source).toEqual("n2");
    expect(result.edges[0]?.target).toEqual("n5");
    expect(result.edges[1]?.source).toEqual("n2");
    expect(result.edges[1]?.target).toEqual("n6");
  });

  test("indents under pointers should also produce edge to pointer", () => {
    const result = parse(`
b
a
  (b)
    c`);
    expect(result.edges[0]?.source).toEqual("n3");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.edges[1]?.source).toEqual("n2");
    expect(result.edges[1]?.target).toEqual("n5");
  });

  /* Misc */
  test("should ignore empty lines", () => {
    const result = parse(`a\n\n\tb`);
    expect(result.nodes.length).toEqual(2);
    expect(result.edges.length).toEqual(1);
  });

  test("should allow escaped colons in labels", () => {
    const result = parse(`this line has a colon \\: in it`);
    expect(result.nodes[0]?.data.label).toEqual("this line has a colon : in it");
  });

  test("should allow escaped slashes in labels", () => {
    const result = parse(`this line has two slashes \\/\\/ in it`);
    expect(result.nodes[0]?.data.label).toEqual("this line has two slashes // in it");
  });

  test("emojis should be valid in labels", () => {
    const result = parse(`👍`);
    expect(result.nodes[0]?.data.label).toEqual("👍");
  });

  /* Errors */
  test("should error labeled edge width no indent", () => {
    const label = `A\ntest: B`;
    expect(() => parse(label)).toThrow("Line 2: Edge label without parent");
  });

  test("should error if node ID used more than once", () => {
    const getResult = () => parse(`#hello hi\n#hello hi`);
    expect(getResult).toThrow('Line 2: Duplicate node id "hello"');
  });

  test("should error if edge ID used more than once", () => {
    const getResult = () => parse(`#a hi\n #b: test\n #b: another one`);
    expect(getResult).toThrow('Line 3: Duplicate edge id "b"');
  });

  test("should error intentional duplicate edge Id", () => {
    const getResult = () => parse(`a\n b\n #n1-n2-1: (b)`);
    expect(getResult).toThrow('Line 3: Duplicate edge id "n1-n2-1"');
  });

  test("should error if user creates pointers and node on same line", () => {
    const getResult = () => parse(`a\n\t(b) c`);
    expect(getResult).toThrow("Line 2: Can't create node and pointer on same line");
  });

  test("should error if single line contains multiple pointers", () => {
    const getResult = () => parse(`b\nc\na\n\t(b) (c)`);
    expect(getResult).toThrow("Line 4: Can't create multiple pointers on same line");
  });

  test("should error if you try to open a container on a line with pointers", () => {
    const getResult = () => parse(`a\n\t(b) {\n\t\tc\n\t}`);
    expect(getResult).toThrow("Line 2: Can't create pointer and container on same line");
  });

  // Containers
  test("should create containers from curly brackets", () => {
    const result = parse(`a {\n\tb\n\tc\n}`);
    expect(result.nodes.length).toEqual(3);
    expect(result.nodes[1]?.data.parent).toEqual("n1");
    expect(result.nodes[2]?.data.parent).toEqual("n1");
  });

  test("should create edges inside of containers", () => {
    const result = parse(`a {\n\tb\n\t\tc\n}`);
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.source).toEqual("n2");
    expect(result.edges[0]?.target).toEqual("n3");
    expect(result.nodes.slice(1).every((n) => n.data.parent === "n1")).toEqual(true);
  });

  test("can create edges to a container", () => {
    const result = parse(`
a {
  b
}
c
  (a)`);
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.source).toEqual("n5");
    expect(result.edges[0]?.target).toEqual("n2");
    expect(result.nodes[1]?.data.parent).toEqual("n2");
  });

  test("should allow nesting containers", () => {
    const result = parse(`
a {
  b {
    c
  }
}
    `);
    expect(result.nodes.length).toEqual(3);
    expect(result.nodes[1]?.data.parent).toEqual("n2");
    expect(result.nodes[2]?.data.parent).toEqual("n3");
  });

  test("should create a parent node with no label if none given", () => {
    const result = parse(`
{
  a
}`);
    expect(result.nodes.length).toEqual(2);
    expect(result.nodes[0]?.data.label).toEqual("");
    expect(result.nodes[1]?.data.parent).toEqual("n2");
  });

  test("nodes that are containers should have an isParent flag", () => {
    const result = parse(`
a {
  b
}`);
    expect(result.nodes[0]?.data.isParent).toEqual(true);
  });

  const parentOf = (result: ReturnType<typeof parse>, id: string) =>
    result.nodes.find((n) => n.data.id === id)?.data.parent;

  test("a reference inside a container places that node in the container", () => {
    const result = parse(`
Task A #a
Task B #b
  (#a)
Sprint 1 #sprint {
  (#a)
  (#b)
  Task C #c
}`);
    expect(parentOf(result, "a")).toEqual("sprint");
    expect(parentOf(result, "b")).toEqual("sprint");
    expect(parentOf(result, "c")).toEqual("sprint");
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.source).toEqual("b");
    expect(result.edges[0]?.target).toEqual("a");
  });

  test("an unindented reference inside a container places that node in the container", () => {
    const result = parse(`
Task A #a
Sprint #sprint {
(#a)
}`);
    expect(parentOf(result, "a")).toEqual("sprint");
  });

  test("label and class references inside a container place every match in the container", () => {
    const result = parse(`
Task A #a
Task B #b.todo
Task C #c.todo
Sprint #sprint {
  (Task A)
  (.todo)
}`);
    expect(parentOf(result, "a")).toEqual("sprint");
    expect(parentOf(result, "b")).toEqual("sprint");
    expect(parentOf(result, "c")).toEqual("sprint");
    expect(result.edges.length).toEqual(0);
  });

  test("a reference inside a container can point at a node declared later", () => {
    const result = parse(`
Sprint #sprint {
  (#a)
}
Task A #a`);
    expect(parentOf(result, "a")).toEqual("sprint");
  });

  test("a reference nested under a node inside a container makes an edge, not a member", () => {
    const result = parse(`
Task A #a
Sprint #sprint {
  Task C #c
    (#a)
}`);
    expect(parentOf(result, "a")).toBeUndefined();
    expect(parentOf(result, "c")).toEqual("sprint");
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.source).toEqual("c");
    expect(result.edges[0]?.target).toEqual("a");
  });

  test("a node in a sibling container stays put but its leading reference still draws edges", () => {
    const result = parse(`
One #one {
  Task A #a
}
Two #two {
  (#a)
    Task B #b
}`);
    expect(parentOf(result, "a")).toEqual("one");
    expect(parentOf(result, "b")).toEqual("two");
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.source).toEqual("a");
    expect(result.edges[0]?.target).toEqual("b");
  });

  test("a reference in an inner container moves a node out of the outer container", () => {
    const result = parse(`
Outer #outer {
  Task A #a
  Inner #inner {
    (#a)
  }
}`);
    expect(parentOf(result, "a")).toEqual("inner");
    expect(parentOf(result, "inner")).toEqual("outer");
  });

  test("an inner container referencing its outer container leaves the outer parentless", () => {
    const result = parse(`
Outer #outer {
  Inner #inner {
    (#outer)
  }
}`);
    expect(parentOf(result, "outer")).toBeUndefined();
    expect(parentOf(result, "inner")).toEqual("outer");
  });

  test("when two sibling containers reference one node the first wins", () => {
    const result = parse(`
Task A #a
One #one {
  (#a)
}
Two #two {
  (#a)
}`);
    expect(parentOf(result, "a")).toEqual("one");
  });

  test("a reference matching an edge label does not give the edge a parent", () => {
    const result = parse(`
Task A #a
  go: Task B #b
Sprint #sprint {
  (go)
}`);
    expect(result.edges.length).toEqual(1);
    expect(result.edges[0]?.data.label).toEqual("go");
    expect(result.edges[0]?.data.parent).toBeUndefined();
    expect(result.nodes.length).toEqual(3);
  });

  test("a dedent forgets deeper ancestors", () => {
    const result = parse(`a\n  b\nc\n   d`);
    expect(result.edges.map((e) => [e.source, e.target])).toEqual([
      ["n1", "n2"],
      ["n3", "n4"],
    ]);
  });

  test("features parse the same regardless of earlier parses", () => {
    parse(`foo #x bar\nb #yy`);
    const result = parse(`a #x.c[k=v]\n  b #y`);
    expect(result.nodes.map((n) => n.data.id)).toEqual(["x", "y"]);
    expect(result.nodes[0]?.data.k).toEqual("v");
  });

  test("features on a later line survive trailing text on an earlier line", () => {
    const result = parse(`foo #x bar\nb #yy`);
    expect(result.nodes.map((n) => n.data.id)).toEqual(["x", "yy"]);
  });
});

test("parsing a stringified graph preserves URL labels and metadata", () => {
  const graph = parse(
    "Visit https://example.com/a #u[k=1]\n  #link[active] Open: (#v)\nDestination #v",
  );
  const result = parse(stringify(graph));

  expect(graph.nodes[0]?.data).toMatchObject({
    id: "u",
    label: "Visit https://example.com/a",
    k: 1,
  });
  expect(graph.edges[0]?.data).toMatchObject({ id: "link", label: "Open", active: true });
  expect(result.nodes.map(({ data }) => data)).toEqual(graph.nodes.map(({ data }) => data));
  expect(result.edges.map(({ source, target, data }) => ({ source, target, data }))).toEqual(
    graph.edges.map(({ source, target, data }) => ({ source, target, data })),
  );
});
