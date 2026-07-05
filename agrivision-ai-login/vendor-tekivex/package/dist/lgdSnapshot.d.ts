import type { DivisionsLoader } from './types.js';
export interface LgdSnapshotOptions {
    /**
     * Filter to a specific subset of state codes (ISO 3166-2). Useful when
     * a product only operates in certain states (e.g. a Maharashtra-only
     * municipal app). Defaults to all 36 states/UTs.
     */
    onlyStates?: readonly string[];
}
/**
 * Build a DivisionsLoader backed by the bundled LGD snapshot. Pass to
 * `TkxAddressInput`'s `divisionsSource` prop.
 *
 * @example
 *   import { lgdSnapshot } from 'tekivex-india-admin';
 *   // Memoize at module level so identity is stable across renders:
 *   const divisions = lgdSnapshot();
 *
 *   function ShippingForm() {
 *     const [addr, setAddr] = useState({});
 *     return <TkxAddressInput value={addr} onChange={setAddr} divisionsSource={divisions} />;
 *   }
 *
 * @example  // Maharashtra-only product:
 *   const divisions = lgdSnapshot({ onlyStates: ['IN-MH'] });
 */
export declare function lgdSnapshot(options?: LgdSnapshotOptions): DivisionsLoader;
/** Snapshot metadata (date, attribution). Useful for displaying "data
 *  current as of YYYY-MM-DD" in a settings/about page. */
export declare const lgdSnapshotMeta: {
    readonly snapshotDate: string;
    readonly provider: "Ministry of Panchayati Raj, Government of India";
    readonly source: "Local Government Directory (LGD)";
    readonly sourceUrl: "https://lgdirectory.gov.in/";
    readonly license: "GODL-India v1.0";
};
//# sourceMappingURL=lgdSnapshot.d.ts.map