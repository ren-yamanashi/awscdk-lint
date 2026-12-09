import { RuleTester } from "@typescript-eslint/rule-tester";

import { requirePassingThis } from "../rules/require-passing-this";

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      projectService: {
        allowDefaultProject: ["*.ts*"],
      },
    },
  },
});

ruleTester.run("require-passing-this", requirePassingThis, {
  valid: [
    // WHEN: passing `this` to a constructor
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleConstruct(this, "ValidId");
        }
      }
      `,
    },
    // WHEN: instantiated class does not extend Construct
    {
      code: `
      class Construct {}
      class SampleConstruct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleConstruct(scope, "ValidId");
        }
      }
      `,
    },
    // WHEN: property name is not `scope`
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(validProperty: Construct, id: string) {
          super(validProperty, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleConstruct(scope, "ValidId");
        }
      }
      `,
    },
    // WHEN: new expression is inside a standalone function (no class context)
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      function createResource(scope: Construct, id: string) {
        new SampleConstruct(scope, id);
      }
      `,
    },
    // WHEN: new expression is inside an arrow function (no class context)
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      const createResource = (scope: Construct, id: string) => {
        new SampleConstruct(scope, id);
      };
      `,
    },
    // WHEN: new expression is inside a class that does not extend Construct
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class NotAConstruct {
        create(scope: Construct) {
          new SampleConstruct(scope, "Id");
        }
      }
      `,
    },
    // WHEN: allowNonThisAndDisallowScope is true and passing a non-scope variable
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          const sample = new SampleConstruct(this, "Sample");
          new SampleConstruct(sample, "ValidId");
        }
      }
      `,
      options: [{ allowNonThisAndDisallowScope: true }],
    },
    // WHEN: subclass redeclares a constructor that does not follow (scope, id)
    {
      code: `
      class Construct {}
      class Target extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class Wrapped extends Target {
        constructor(config: { scope: Construct }) {
          super(config.scope, "Fixed");
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new Wrapped({ scope });
        }
      }
      `,
    },
    // WHEN: no options are passed, the default (`allowNonThisAndDisallowScope: true`) applies
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          const sample = new SampleConstruct(this, "Sample");
          new SampleConstruct(sample, "ValidId");
        }
      }
      `,
    },
    // WHEN: an empty options object is passed, the default (`allowNonThisAndDisallowScope: true`) still applies
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          const sample = new SampleConstruct(this, "Sample");
          new SampleConstruct(sample, "ValidId");
        }
      }
      `,
      options: [{}],
    },
    // WHEN: a Stack subclass is instantiated at the top level (no enclosing class)
    {
      code: `
      class Construct {}
      class Stack extends Construct {}
      class App extends Construct {}
      class SampleStack extends Stack {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      const app = new App();
      new SampleStack(app, "Sample");
      `,
    },
    // WHEN: App is instantiated with a props object at the top level
    {
      code: `
      class Construct {}
      class App extends Construct {
        constructor(props: object) {
          super();
        }
      }
      const app = new App({});
      `,
    },
    // WHEN: a Stack subclass is instantiated with 'scope' inside a Construct class
    {
      code: `
      class Construct {}
      class Stack extends Construct {}
      class SampleStack extends Stack {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleStack(scope, "Sample");
        }
      }
      `,
    },
    // WHEN: new expression is inside a static property or static accessor initializer
    {
      code: `
      class Construct {}
      class Bucket extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        static make = (scope: Construct) => new Bucket(scope, "InProperty");
        static accessor create = (scope: Construct) => new Bucket(scope, "InAccessor");
      }
      `,
    },
    // WHEN: new expression is inside a static method, static block or function expression
    {
      code: `
      class Construct {}
      class Bucket extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        static withBucket(scope: Construct, id: string) {
          new Bucket(scope, "AuditBucket");
          return new TestConstruct(scope, id);
        }
        static {
          const scope = new Construct();
          new Bucket(scope, "InBlock");
        }
        constructor(scope: Construct, id: string) {
          super(scope, id);
          [1].forEach(function () {
            new Bucket(scope, "InFunction");
          });
        }
      }
      `,
    },
  ],
  invalid: [
    // WHEN: a Construct and a plain class are instantiated with `scope` in the same file
    // NOTE: only the Construct is reported, which pins that the two classes are judged separately
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class PlainClass {
        constructor(scope: Construct, id: string) {}
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new PlainClass(scope, "PlainId");
          new SampleConstruct(scope, "ValidId");
        }
      }
      `,
      errors: [{ messageId: "missingPassingThis" }],
      output: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class PlainClass {
        constructor(scope: Construct, id: string) {}
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new PlainClass(scope, "PlainId");
          new SampleConstruct(this, "ValidId");
        }
      }
      `,
    },
    // WHEN: passing 'scope' variable
    {
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleConstruct(scope, "ValidId");
        }
      }
      `,
      errors: [{ messageId: "missingPassingThis" }],
      output: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new SampleConstruct(this, "ValidId");
        }
      }
      `,
    },
    // WHEN: instantiated class inherits its constructor from a parent Construct
    {
      code: `
      class Construct {}
      class Target extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class Inherited extends Target {}
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new Inherited(scope, "X");
        }
      }
      `,
      errors: [{ messageId: "missingPassingThis" }],
      output: `
      class Construct {}
      class Target extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class Inherited extends Target {}
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          new Inherited(this, "X");
        }
      }
      `,
    },
    // WHEN: allowNonThisAndDisallowScope is false and not passing `this`
    {
      options: [{ allowNonThisAndDisallowScope: false }],
      code: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          const otherVar = "test";
          new SampleConstruct(otherVar, "ValidId");
        }
      }
      `,
      errors: [{ messageId: "missingPassingThis" }],
      output: `
      class Construct {}
      class SampleConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
        }
      }
      class TestConstruct extends Construct {
        constructor(scope: Construct, id: string) {
          super(scope, id);
          const otherVar = "test";
          new SampleConstruct(this, "ValidId");
        }
      }
      `,
    },
  ],
});
