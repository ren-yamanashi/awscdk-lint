import { noConstructInPublicPropertyOfConstruct } from "../rules/no-construct-in-public-property-of-construct";
import { createTypeAwareRuleTester } from "./type-aware-rule-tester";

const ruleTester = createTypeAwareRuleTester();

ruleTester.run(
  "no-construct-in-public-property-of-construct",
  noConstructInPublicPropertyOfConstruct,
  {
    valid: [
      {
        name: "public field type is class whose declaration-merged base class has no matching interface",
        code: `
          class Construct {}
          class Resource {}
          export abstract class BaseLoadBalancer extends Resource {
            constructor() {
              super();
            }
          }
          // NOTE: declaration merging leaves the base class without a matching read-only interface
          export interface BaseLoadBalancer {
            addListener(): void;
          }
          export class ApplicationLoadBalancer extends BaseLoadBalancer {
            constructor() {
              super();
            }
          }
          class TestClass extends Construct {
            public loadBalancer: ApplicationLoadBalancer;
          }
        `,
      },
      {
        name: "field type is not class (string)",
        code: `
          class Construct {}
          class TestClass extends Construct {
            public test: string;
          }
        `,
      },
      {
        name: "field type is not class (interface)",
        code: `
          class Construct {}
          interface ITest {
            value: string;
          }
          class TestClass extends Construct {
            public test: ITest;
          }
        `,
      },
      {
        name: "field type is not class (type alias)",
        code: `
          class Construct {}
          type TestType = {
            value: string;
          };
          class TestClass extends Construct {
            public test: TestType;
          }
        `,
      },
      {
        name: "field is private",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            private test: Bucket;
          }
        `,
      },
      {
        name: "field is protected",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            protected test: Bucket;
          }
        `,
      },
      {
        name: "field has no type annotation",
        code: `
          class Construct {}
          class TestClass extends Construct {
            public test;
          }
        `,
      },
      {
        name: "field has no type annotation but initializer is Construct instance (not inferred)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public readonly bucket = new Bucket();
          }
        `,
      },
      {
        name: "class does not extend Construct",
        code: `
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass {
            public test: Bucket;
          }
        `,
      },
      {
        name: "class extends Resource but only implements IResource interface",
        code: `
          class Construct {}
          interface IResource {
            resourceId: string;
          }
          class Resource {
            resourceId: string;
            constructor() {
              this.resourceId = "resource-id";
            }
          }
          export class MetricFilter extends Resource {
            readonly metricName: string;
            constructor() {
              super();
            }
          }
          class TestClass extends Construct {
            public test: MetricFilter;
          }
        `,
      },
      // NOTE: constructor parameter properties are intentionally out of scope for this rule
      {
        name: "constructor parameter property type is class that extends Resource (Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            constructor(public test: Bucket) {
              super();
            }
          }
        `,
      },
      {
        name: "constructor parameter property with a default value type is class that extends Resource (Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            constructor(public test: Bucket = undefined!) {
              super();
            }
          }
        `,
      },
      {
        name: "constructor parameter property type is array of class that extends Resource (Bucket[])",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            constructor(public buckets: Bucket[]) {
              super();
            }
          }
        `,
      },
      {
        name: "constructor parameter property type is Array generic type wrapping class that extends Resource (Array<Bucket>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            constructor(public buckets: Array<Bucket>) {
              super();
            }
          }
        `,
      },
      {
        name: "constructor parameter property type is Readonly utility type wrapping class that extends Resource",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            constructor(public readonly bucket: Readonly<Bucket>) {
              super();
            }
          }
        `,
      },
      {
        name: "public field type is a recursive type alias that never contains a Construct (type Nested = string | Nested[])",
        code: `
          class Construct {}
          type Nested = string | Nested[];
          class TestClass extends Construct {
            public value: Nested;
          }
        `,
      },
      {
        name: "public field type is one of two mutually recursive type aliases that never contain a Construct",
        code: `
          class Construct {}
          type Left = string | Right[];
          type Right = number | Left[];
          class TestClass extends Construct {
            public value: Left;
          }
        `,
      },
      {
        name: "public field type is the class constructor, not an instance (typeof Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucketClass: typeof Bucket;
          }
        `,
      },
    ],
    invalid: [
      {
        name: "public field type is class whose declaration-merged base class implements a matching interface (Topic extends TopicBase)",
        code: `
          class Construct {}
          class Resource {}
          interface ITopic {
            topicArn: string;
          }
          export abstract class TopicBase extends Resource implements ITopic {
            abstract readonly topicArn: string;
            constructor() {
              super();
            }
          }
          // NOTE: reproduces the generated CDK augmentation that merges an interface into the base class
          export interface TopicBase {
            addSubscription(): void;
          }
          export class Topic extends TopicBase {
            readonly topicArn: string;
            constructor() {
              super();
              this.topicArn = "test-topic";
            }
          }
          class TestClass extends Construct {
            public topic: Topic;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Record with Construct as value type (Record<string, Bucket>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucketMap: Record<string, Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class that extends Resource (Bucket extends BucketBase)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public test: Bucket;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field with a definite assignment assertion type is class that extends Resource (Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public readonly test!: Bucket;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public optional field type is class that extends Resource (Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public readonly test?: Bucket;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field with an initializer type is class that extends Resource (Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public readonly test: Bucket = undefined!;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class that extends Resource (BucketBase)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          class TestClass extends Construct {
            public test: BucketBase;
          }
      `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class that extends Resource (FargateService implements IFargateService)",
        code: `
          class Construct {}
          class Resource {}
          interface IService {
            serviceArn: string;
          }
          interface IFargateService extends IService {}
          export abstract class BaseService extends Resource implements IService {
            abstract readonly serviceArn: string;
            constructor() {
              super();
            }
          }
          export class FargateService extends BaseService implements IFargateService {
            readonly serviceArn: string;
            constructor() {
              super();
            }
          }
          class TestClass extends Construct {
            public test: FargateService;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class that extends Resource (FargateService implements ecs.IFargateService)",
        code: `
          class Construct {}
          class Resource {}
          interface IService {
            serviceArn: string;
          }
          declare module ecs {
            export interface IFargateService extends IService {}
          }
          export abstract class BaseService extends Resource implements IService {
            abstract readonly serviceArn: string;
            constructor() {
              super();
            }
          }
          export class FargateService extends BaseService implements ecs.IFargateService {
            readonly serviceArn: string;
            constructor() {
              super();
            }
          }
          class TestClass extends Construct {
            public test: FargateService;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is a wrapper class that reuses the CDK class name (Bucket extends s3.Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          namespace s3 {
            export abstract class BucketBase extends Resource implements IBucket {
              abstract readonly bucketName: string;
              constructor() {
                super();
              }
            }
            export class Bucket extends BucketBase {
              readonly bucketName: string;
              constructor() {
                super();
                this.bucketName = "test-bucket";
              }
            }
          }
          export class Bucket extends s3.Bucket {}
          class TestClass extends Construct {
            public test: Bucket;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is a wrapper class with a different name (MyBucket extends s3.Bucket)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          namespace s3 {
            export abstract class BucketBase extends Resource implements IBucket {
              abstract readonly bucketName: string;
              constructor() {
                super();
              }
            }
            export class Bucket extends BucketBase {
              readonly bucketName: string;
              constructor() {
                super();
                this.bucketName = "test-bucket";
              }
            }
          }
          export class MyBucket extends s3.Bucket {}
          class TestClass extends Construct {
            public test: MyBucket;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class that extends a base class implementing a matching interface (S3OriginAccessControl)",
        code: `
          class Construct {}
          class Resource {}
          interface IOriginAccessControl {
            originAccessControlId: string;
          }
          export abstract class OriginAccessControlBase extends Resource implements IOriginAccessControl {
            abstract readonly originAccessControlId: string;
            constructor() {
              super();
            }
          }
          export class S3OriginAccessControl extends OriginAccessControlBase {
            readonly originAccessControlId: string;
            constructor() {
              super();
              this.originAccessControlId = "test-id";
            }
          }
          class TestClass extends Construct {
            public test: S3OriginAccessControl;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is class with BaseV{number} pattern (TableBaseV2)",
        code: `
          class Construct {}
          class Resource {}
          interface ITableV2 {
            tableName: string;
          }
          export class TableBaseV2 extends Resource implements ITableV2 {
            readonly tableName: string;
            constructor() {
              super();
              this.tableName = "test-table";
            }
          }
          class TestClass extends Construct {
            public test: TableBaseV2;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is array of class that extends Resource (Bucket[])",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public buckets: Bucket[];
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Array generic type wrapping class that extends Resource (Array<Bucket>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public buckets: Array<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Readonly utility type wrapping class that extends Resource",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public readonly bucket: Readonly<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Partial utility type wrapping class that extends Resource",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Partial<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is inline mapped type over class that extends Resource ({ [Key in keyof Bucket]: Bucket[Key] })",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: { [Key in keyof Bucket]: Bucket[Key] };
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is custom type alias wrapping class that extends Resource (MyWrapper<Bucket>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          type MyWrapper<T> = T;
          class TestClass extends Construct {
            public bucket: MyWrapper<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is nested generics (Promise<Array<Bucket>>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Promise<Array<Bucket>>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Tuple type",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public buckets: [Bucket, Bucket];
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Class in Union type",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Bucket | { bucketName: string };
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is two-dimensional array of class that extends Resource (Bucket[][])",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public buckets: Bucket[][];
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Optional type (Bucket | undefined)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Bucket | undefined;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Optional type (Bucket | null)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Bucket | null;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Class in Intersection type",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Bucket & { customProp: string };
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is Required utility type wrapping class that extends Resource",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: Required<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is NonNullable utility type wrapping class that extends Resource",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          class TestClass extends Construct {
            public bucket: NonNullable<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is interface generic type wrapping class that extends Resource (Wrapper<Bucket>)",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          interface Wrapper<T> {
            value: T;
          }
          class TestClass extends Construct {
            public bucket: Wrapper<Bucket>;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
      {
        name: "public field type is a recursive type alias containing class that extends Resource (type Nested = Bucket | Nested[])",
        code: `
          class Construct {}
          class Resource {}
          interface IBucket {
            bucketName: string;
          }
          export abstract class BucketBase extends Resource implements IBucket {
            abstract readonly bucketName: string;
            constructor() {
              super();
            }
          }
          export class Bucket extends BucketBase {
            readonly bucketName: string;
            constructor() {
              super();
              this.bucketName = "test-bucket";
            }
          }
          type Nested = Bucket | Nested[];
          class TestClass extends Construct {
            public value: Nested;
          }
        `,
        errors: [{ messageId: "invalidPublicPropertyOfConstruct" }],
      },
    ],
  },
);
