import { noConstructInInterface } from "../rules/no-construct-in-interface";
import { createTypeAwareRuleTester } from "./type-aware-rule-tester";

const ruleTester = createTypeAwareRuleTester();

ruleTester.run("no-construct-in-interface", noConstructInInterface, {
  valid: [
    {
      name: "property type is class whose declaration-merged base class has no matching interface",
      code: `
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
      interface MyConstructProps {
        loadBalancer: ApplicationLoadBalancer;
      }
      `,
    },
    {
      name: "property type is not class (string)",
      code: `
      interface TestInterface {
        test: string;
      }
      `,
    },
    {
      name: "property type is not class (type alias)",
      code: `
      type TestType = {
        test: string;
      };
      interface TestInterface {
        test: TestType;
      }
      `,
    },
    {
      name: "property type is not class (undefined)",
      code: `
      interface TestInterface {
        test: undefined;
      }
      `,
    },
    {
      name: "property type is class but not Resource type",
      code: `
      class TestClass {}
      interface TestInterface {
        test: TestClass;
      }
      `,
    },
    {
      name: `property type is class that extends Resource but does not implement matching interface`,
      code: `
      class Resource {}
      export abstract class BaseLoadBalancer extends Resource {
        constructor() {
          super();
        }
      }
      interface MyConstructProps {
        bucket: BaseLoadBalancer;
      }
      `,
    },
    {
      name: `property type is array of class that extends Resource but does not implement matching interface`,
      code: `
      class Resource {}
      export abstract class BaseLoadBalancer extends Resource {
        constructor() {
          super();
        }
      }
      interface MyConstructProps {
        bucket: BaseLoadBalancer[];
      }
      `,
    },
    {
      name: `property type is class that extends Resource but implements non-matching interface`,
      code: `
      class Resource {}
      interface IVersion {
        version: string;
      }
      export class EdgeFunction extends Resource implements IVersion {
        constructor() {
          super();
        }
      }
      interface MyConstructProps {
        bucket: EdgeFunction;
      }
      `,
    },
    {
      name: "property type is Record with interface value (Record<string, IBucket>)",
      code: `
      interface IBucket {
        bucketName: string;
      }
      interface MyConstructProps {
        bucketsByName: Record<string, IBucket>;
      }
      `,
    },
    {
      name: `property type is interface (not construct class) even if there is a class implementing it in module`,
      code: `
      class Resource {}

      declare module baseService {
        interface IService {
          serviceArn: string;
        }
        export abstract class BaseService extends Resource implements IService {
          abstract readonly serviceArn: string;
          constructor() {
            super();
          }
        }
      }

      declare module ecs {
        export interface IFargateService extends baseService.IService {}
        export class FargateService extends baseService.BaseService implements IFargateService {
          readonly serviceArn: string;
          constructor() {
            super();
          }
        }
      }
      interface MyConstructProps {
        bucket: ecs.IFargateService;
      }
      `,
    },
    {
      name: "property key is a string literal and property type is interface (not construct class)",
      code: `
      interface IBucket {
        bucketName: string;
      }
      interface MyConstructProps {
        readonly "quotedBucket": IBucket;
      }
      `,
    },
    {
      name: "computed identifier key is skipped even when the property type is a construct class",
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
      const bucketKey = "bucket";
      interface MyConstructProps {
        readonly [bucketKey]: Bucket;
      }
      `,
    },
    {
      name: "computed string literal key is skipped even when the property type is a construct class",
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
      interface MyConstructProps {
        readonly ["quotedBucket"]: Bucket;
      }
      `,
    },
    {
      name: "property type is a recursive type alias that never contains a Construct (type Nested = string | Nested[])",
      code: `
      type Nested = string | Nested[];
      interface MyConstructProps {
        value: Nested;
      }
      `,
    },
    {
      name: "property type is one of two mutually recursive type aliases that never contain a Construct",
      code: `
      type Left = string | Right[];
      type Right = number | Left[];
      interface MyConstructProps {
        value: Left;
      }
      `,
    },
    {
      name: "property type is the class constructor, not an instance (typeof Bucket)",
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
      interface MyConstructProps {
        bucketClass: typeof Bucket;
      }
      `,
    },
    {
      name: `property type is mapped type instantiated from a generic declaration with class that extends Resource (Wrap<Bucket>["value"])`,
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
      // NOTE: a mapped type is read from its declaration, where T is still a type parameter
      interface Wrap<T> {
        value: { [Key in keyof T]: T[Key] };
      }
      interface MyConstructProps {
        bucket: Wrap<Bucket>["value"];
      }
      `,
    },
  ],
  invalid: [
    {
      name: "property type is a generic class whose base class implements a matching interface",
      code: `
      class Resource {}
      interface IBucket {}
      export class Bucket extends Resource implements IBucket {
        constructor() {
          super();
        }
      }
      export class TypedBucket<T> extends Bucket {
        readonly tag?: T;
      }
      export interface MyProps {
        readonly typed: TypedBucket<string>;
      }`,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class whose declaration-merged base class implements a matching interface (Topic extends TopicBase)",
      code: `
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
      interface MyConstructProps {
        topic: Topic;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class that extends Resource (Bucket extends BucketBase)",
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
      interface MyConstructProps {
        bucket: Bucket;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class that extends Resource (BucketBase)",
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
      interface MyConstructProps {
        bucket: BucketBase;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class that extends Resource (EmailIdentity extends EmailIdentityBase)",
      code: `
      class Resource {}
      interface IEmailIdentity {
        emailIdentityName: string;
      }
      export abstract class EmailIdentityBase extends Resource implements IEmailIdentity {
        abstract readonly emailIdentityName: string;
        constructor() {
          super();
        }
      }
      export class EmailIdentity extends EmailIdentityBase {
        constructor() {
          super();
        }
      }
      interface MyConstructProps {
        bucket: EmailIdentity;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class that extends Resource (FargateService implements IFargateService)",
      code: `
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
      interface MyConstructProps {
        bucket: FargateService;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class that extends Resource (FargateService implements ecs.IFargateService)",
      code: `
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
      interface MyConstructProps {
        bucket: FargateService;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class defined in module that extends Resource (ecs.FargateService)",
      code: `
      class Resource {}
      interface IService {
        serviceArn: string;
      }
      export interface IFargateService extends IService {}
      export abstract class BaseService extends Resource implements IService {
        abstract readonly serviceArn: string;
        constructor() {
          super();
        }
      }

      declare module ecs {
        export class FargateService extends BaseService implements IFargateService {
          readonly serviceArn: string;
          constructor() {
            super();
          }
        }
      }
      interface MyConstructProps {
        bucket: ecs.FargateService;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is a wrapper class that reuses the CDK class name (Bucket extends s3.Bucket)",
      code: `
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
      interface MyConstructProps {
        bucket: Bucket;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is a wrapper class with a different name (MyBucket extends s3.Bucket)",
      code: `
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
      interface MyConstructProps {
        bucket: MyBucket;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: `
      property type is class that extends a base class implementing a matching interface
      (S3OriginAccessControl extends OriginAccessControlBase)`,
      code: `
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
      interface MyConstructProps {
        originAccessControl: S3OriginAccessControl;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is class with BaseV{number} pattern (TableBaseV2)",
      code: `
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
      interface MyConstructProps {
        table: TableBaseV2;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is array of class that extends Resource (Bucket[])",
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
      interface MyConstructProps {
        bucket: Bucket[];
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Array generics type wrapping class that extends Resource (Array<Bucket>)",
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
      interface MyConstructProps {
        buckets: Array<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Readonly utility type wrapping class that extends Resource",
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
      interface MyConstructProps {
        bucket: Readonly<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Partial utility type wrapping class that extends Resource",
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
      interface MyConstructProps {
        bucket: Partial<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is inline mapped type over class that extends Resource ({ [Key in keyof Bucket]: Bucket[Key] })",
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
      interface MyConstructProps {
        bucket: { [Key in keyof Bucket]: Bucket[Key] };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is inline mapped type with modifiers over class that extends Resource ({ readonly [Key in keyof Bucket]?: Bucket[Key] })",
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
      interface MyConstructProps {
        bucket: { readonly [Key in keyof Bucket]?: Bucket[Key] };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is inline mapped type whose values are class that extends Resource ({ [Key in keyof Bucket]: Bucket })",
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
      interface MyConstructProps {
        bucket: { [Key in keyof Bucket]: Bucket };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is inline mapped type over keys of class that extends Resource whose values are not the class ({ [Key in keyof Bucket]: string })",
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
      interface MyConstructProps {
        bucket: { [Key in keyof Bucket]: string };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: `property type is inline mapped type with optional modifier over some keys of class that extends Resource ({ [Key in "bucketName"]?: Bucket[Key] })`,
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
      interface MyConstructProps {
        bucket: { [Key in "bucketName"]?: Bucket[Key] };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: `property type is inline mapped type over some keys of class that extends Resource whose values may be null ({ [Key in "bucketName"]: Bucket[Key] | null })`,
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
      interface MyConstructProps {
        bucket: { [Key in "bucketName"]: Bucket[Key] | null };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: `property type is inline mapped type over literal keys whose values are class that extends Resource ({ [Key in "a" | "b"]: Bucket })`,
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
      interface MyConstructProps {
        bucket: { [Key in "a" | "b"]: Bucket };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is custom type alias wrapping class that extends Resource (MyWrapper<Bucket>)",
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
      type MyWrapper<T> = T;
      interface MyConstructProps {
        bucket: MyWrapper<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is interface generics type wrapping class that extends Resource (Wrapper<Bucket>)",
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
      interface Wrapper<T> {
        value: T;
      }
      interface MyConstructProps {
        bucket: Wrapper<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is some generics type wrapping class that extends Resource",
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
      interface MyConstructProps {
        bucket: Promise<Array<Bucket>>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class included in Tuple type that extends Resource",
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
      interface MyConstructProps {
        bucket: [Bucket, Bucket];
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Record with Construct as value type (Record<string, Bucket>)",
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
      interface MyConstructProps {
        bucketsByName: Record<string, Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is a nested generic with Construct (Record<string, Bucket[]>)",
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
      interface MyConstructProps {
        nestedBuckets: Record<string, Bucket[]>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Map with Construct as value type (Map<string, Bucket>)",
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
      interface MyConstructProps {
        bucketMap: Map<string, Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is tuple with Construct at non-zero position ([string, Bucket])",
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
      interface MyConstructProps {
        pair: [string, Bucket];
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class included in Union type that extends Resource",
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
      interface MyConstructProps {
        bucket: Bucket | { bucketName: string; };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class two dimension type that extends Resource",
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
      interface MyConstructProps {
        bucket: Bucket[][];
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class with undefined in Union type",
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
      interface MyConstructProps {
        bucket: Bucket | undefined;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class with null in Union type",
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
      interface MyConstructProps {
        bucket: Bucket | null;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Class in Intersection type",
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
      interface MyConstructProps {
        bucket: Bucket & { customProp: string };
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is Required utility type wrapping Class",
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
      interface MyConstructProps {
        bucket: Required<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property type is NonNullable utility type wrapping Class",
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
      interface MyConstructProps {
        bucket: NonNullable<Bucket>;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "property key is a string literal and property type is class that extends Resource",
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
      interface MyConstructProps {
        readonly "quotedBucket": Bucket;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
    {
      name: "identifier key and string literal key are reported alike",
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
      interface MyConstructProps {
        readonly bucket: Bucket;
        readonly "quotedBucket": Bucket;
      }
      `,
      errors: [
        { messageId: "invalidInterfaceProperty" },
        { messageId: "invalidInterfaceProperty" },
      ],
    },
    {
      name: "numeric literal key is reported under its stringified value",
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
      interface MyConstructProps {
        readonly 1: Bucket;
      }
      `,
      errors: [
        {
          messageId: "invalidInterfaceProperty",
          data: { propertyName: "1", typeName: "Bucket" },
        },
      ],
    },
    {
      name: "property type is a recursive type alias containing class that extends Resource (type Nested = Bucket | Nested[])",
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
      type Nested = Bucket | Nested[];
      interface MyConstructProps {
        value: Nested;
      }
      `,
      errors: [{ messageId: "invalidInterfaceProperty" }],
    },
  ],
});
