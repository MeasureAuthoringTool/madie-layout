declare module "@madie/madie-util" {
  import { LifeCycleFn } from "single-spa";
  import { AxiosInstance } from "axios";
  import {
    CqlLibrary,
    Measure,
    Acl,
    UserLogin,
    MeasureReview,
    CqlLibraryReview,
  } from "@madie/madie-models";

  export interface OktaConfig {
    baseUrl: string;
    issuer: string;
    clientId: string;
    redirectUri: string;
    scopes: string[];
    useClassicEngine: boolean;
  }

  export interface ServiceConfig {
    qdmElmTranslationService?: {
      baseUrl: string;
    };
    fhirElmTranslationService?: {
      baseUrl: string;
    };
    terminologyService?: {
      baseUrl: string;
    };
    cqlLibraryService?: {
      baseUrl: string;
    };
    measureService?: {
      baseUrl: string;
    };
    loggingService?: {
      baseUrl: string;
    };
    userService?: {
      baseUrl: string;
    };
    okta?: OktaConfig;
    madieVersion?: string;
    features?: {
      export?: boolean;
      qdmToFhirConversion?: boolean;
    };
  }

  export interface RouteHandlerState {
    canTravel: boolean;
    pendingRoute: string;
  }

  export interface FeatureFlags {
    ShareLibrary: boolean;
    importTestCases: boolean;
    ShareMeasure: boolean;
    QICoreCompositeMeasure: boolean;
    MeasureReviewStatus?: boolean;
    LibraryReviewStatus?: boolean;
  }

  export interface UserRoles {
    roles: string[];
    isAdmin: boolean;
    isReviewer: boolean;
  }

  export const cqlLibraryStore: {
    subscribe: (
      setLibrary: React.Dispatch<React.SetStateAction<CqlLibrary>>
    ) => import("rxjs").Subscription;
    updateLibrary: (measure: CqlLibrary | null) => void;
    initialState: null;
    state: CqlLibrary;
  };

  export const measureStore: {
    subscribe: (
      setMeasureState: React.Dispatch<React.SetStateAction<Measure>>
    ) => import("rxjs").Subscription;
    updateMeasure: (measure: Measure | null) => void;
    initialState: null;
    state: Measure;
  };

  export const routeHandlerStore: {
    subscribe: (
      setRouteHandlerState: React.Dispatch<React.SetStateAction<object>>
    ) => import("rxjs").Subscription;
    updateRouteHandlerState: (routeHandlerState: RouteHandlerState) => void;
    initialState: RouteHandlerState;
    state: RouteHandlerState;
  };

  export function useFeatureFlags(): FeatureFlags;
  export function useUserRoles(): UserRoles;

  export const userRolesStore: {
    subscribe: (
      setUserRoles: React.Dispatch<React.SetStateAction<UserRoles>>
    ) => import("rxjs").Subscription;
    updateUserRoles: (roles: string[] | null) => void;
    initialState: UserRoles;
    state: UserRoles;
  };

  export const adminUserStore: {
    subscribe: (
      setUserState: React.Dispatch<
        React.SetStateAction<import("@madie/madie-models").UserDetails | null>
      >
    ) => import("rxjs").Subscription;
    updateUser: (
      user: import("@madie/madie-models").UserDetails | null
    ) => void;
    initialState: null;
    state: import("@madie/madie-models").UserDetails | null;
  };

  export const featureFlagsStore: {
    subscribe: (
      setRouteHandlerState: React.Dispatch<React.SetStateAction<object>>
    ) => import("rxjs").Subscription;
    updateFeatureFlags: (featureFlags: FeatureFlags) => void;
    initialState: FeatureFlags;
    state: FeatureFlags;
  };

  export function useServiceConfig(): ServiceConfig;
  export function getServiceConfig(): Promise<ServiceConfig>;
  export function getOktaConfig(): Promise<OktaConfig>;

  export function useKeyPress(targetKey: any): boolean;
  export const useOktaTokens: (storageKey?: string) => {
    getAccessToken: () => any;
    getAccessTokenObj: () => any;
    getUserName: () => any;
    getIdToken: () => any;
    getIdTokenObj: () => any;
  };
  export function checkUserCanEdit(
    createdBy: string,
    acls: Array<Acl>,
    draft?: boolean
  ): boolean;
  export function checkUserCanDelete(
    createdBy: string,
    draft?: boolean
  ): boolean;
  export function useOnClickOutside(ref: any, handler: any): void;
  export function wafIntercept(): void;
  export class TerminologyServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    checkLogin(): Promise<Boolean>;
    loginUMLS(apiKey: string): Promise<string>;
    logoutUMLS(): Promise<Boolean>;
  }
  export function useTerminologyServiceApi(): TerminologyServiceApi;
  export class MeasureServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    fetchMeasure(id: string): Promise<Measure>;
    unlockMeasures(): Promise<String>;
  }

  export class CqlLibraryServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    fetchAllOwners(librarySetIds: string[]): Promise<string[]>;
    unlockLibraries(): Promise<String>;
  }

  export class UserServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    loginUser(accessTokenObj: any): Promise<UserLogin>;
    logoutLog(accessTokenObj: any): Promise<UserLogin>;
    fetchUserRoles(): Promise<string[]>;
    getUser(
      harpId: string,
      signal?: AbortSignal
    ): Promise<import("@madie/madie-models").UserDetails>;
    getOwnerDetails(
      harpId: string
    ): Promise<import("@madie/madie-models").UserDetails>;
    getBulkUserDetails(
      harpIds: string[]
    ): Promise<Record<string, import("@madie/madie-models").UserDetails>>;
  }

  export function useMeasureServiceApi(): MeasureServiceApi;
  export function useCqlLibraryServiceApi(): CqlLibraryServiceApi;
  export function useUserServiceApi(): UserServiceApi;

  export class MeasureReviewServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    createMeasureReview(
      measureId: string,
      review: MeasureReview
    ): Promise<MeasureReview>;
    updateMeasureReview(
      measureId: string,
      review: MeasureReview
    ): Promise<MeasureReview>;
    getMeasureReview(measureId: string): Promise<MeasureReview | null>;
    getMeasureReviewsByMeasureSetId(
      measureSetId: string
    ): Promise<MeasureReview[]>;
  }
  export function useMeasureReviewServiceApi(): MeasureReviewServiceApi;

  export class CqlLibraryReviewServiceApi {
    constructor(baseUrl: string, getAccessToken: () => string);
    createCqlLibraryReview(
      libraryId: string,
      review: CqlLibraryReview
    ): Promise<CqlLibraryReview>;
    updateCqlLibraryReview(
      libraryId: string,
      review: CqlLibraryReview
    ): Promise<CqlLibraryReview>;
    getCqlLibraryReview(libraryId: string): Promise<CqlLibraryReview | null>;
    getCqlLibraryReviewsByLibrarySetId(
      librarySetId: string
    ): Promise<CqlLibraryReview[]>;
  }
  export function useCqlLibraryReviewServiceApi(): CqlLibraryReviewServiceApi;

  export function useDocumentTitle(
    title: string,
    prevailOnMount?: boolean
  ): void;

  export function ExportMeasureDialog(props: {
    open: boolean;
    measure: Measure;
    onClose: () => void;
    onExport: (exportType: string) => void;
  }): JSX.Element;

  export const bootstrap: LifeCycleFn<void>;
  export const mount: LifeCycleFn<void>;
  export const unmount: LifeCycleFn<void>;
  export const axios: AxiosInstance;
  export const ApiContextProvider: React.Provider<ServiceConfig>;
  export const ApiContextConsumer: React.Consumer<ServiceConfig>;
  export const OktaConfig: OktaConfig;

  export function useIsRoleOrFeatureEnabled(feature: string): boolean;
}
