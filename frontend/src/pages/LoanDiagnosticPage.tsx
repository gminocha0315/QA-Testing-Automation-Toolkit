import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchJSON } from "../api";

interface LoanForm {
  lienType: string;
  loanPurpose: string;
  loanType: string;
  amortizationTypes: string[];
  loanTerms: string[];
  productTypes: string[];
  loanAmount: string;
  priceEstimatedValue: string;
  appraisalAmount: string;
  cashOutAmount: string;
  primaryMortgageTotal: string;
  secondMortgageAmount: string;
  propertyType: string;
  state: string;
  county: string;
  stories: string;
  numberOfUnits: string;
  occupancy: string;
  ficoScore: string;
  desiredPrice: string;
  desiredLockPeriod: string;
  dti: string;
  firstName: string;
  lastName: string;
  propertyAddress: string;
  city: string;
  zipcode: string;
  monthlyQualifyingIncome: string;
  // Borrower personal details
  borrowerDOB: string;
  borrowerEmail: string;
  borrowerPhone: string;
  borrowerMobilePhone: string;
  maritalStatus: string;
  dependentCount: string;
  selfEmployed: string;
  // Current address / residency
  currentStreetAddress: string;
  currentCity: string;
  currentState: string;
  currentZipcode: string;
  currentRent: string;
}

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
  "Wisconsin","Wyoming","District of Columbia"
];

const LOAN_PURPOSES = ["Purchase","Refi Cashout","Refi Rate-Term/Limited C.O.","FHA Streamline Refi","VA Rate Reduction"];
const LOAN_TYPES = ["Non Conforming","Conventional","FHA","VA","USDA Rural Housing"];
const AMORTIZATION_TYPES = ["Fixed","ARM"];
const LOAN_TERMS = ["10 Yrs","15 Yrs","20 Yrs","25 Yrs","30 Yrs","40 Yrs","Non-Standard Term"];
const PRODUCT_TYPES = ["Standard","Expanded Guidelines","NonQM","Jumbo","Government"];
const PROPERTY_TYPES = [
  "Single Family","Condo","PUD","Coop","Modular","Condotel","Timeshare","Townhouse",
  "Manufactured Single Wide","Non-Warrantable Condo","Detached Condo","Manufactured Double Wide"
];
const STORIES = ["One","Two","Three"];
const UNIT_COUNTS = ["One","Two","Three","Four"];
const OCCUPANCIES = ["Primary Residence","Second Home","Investment Property"];

const initialForm: LoanForm = {
  lienType: "First",
  loanPurpose: "Purchase",
  loanType: "",
  amortizationTypes: [],
  loanTerms: [],
  productTypes: [],
  loanAmount: "",
  priceEstimatedValue: "",
  appraisalAmount: "",
  cashOutAmount: "0",
  primaryMortgageTotal: "",
  secondMortgageAmount: "0",
  propertyType: "Single Family",
  state: "",
  county: "",
  stories: "One",
  numberOfUnits: "One",
  occupancy: "Primary Residence",
  ficoScore: "",
  desiredPrice: "100",
  desiredLockPeriod: "",
  dti: "22",
  firstName: "",
  lastName: "",
  propertyAddress: "",
  city: "",
  zipcode: "",
  monthlyQualifyingIncome: "",
  borrowerDOB: "",
  borrowerEmail: "",
  borrowerPhone: "",
  borrowerMobilePhone: "",
  maritalStatus: "",
  dependentCount: "0",
  selfEmployed: "false",
  currentStreetAddress: "",
  currentCity: "",
  currentState: "",
  currentZipcode: "",
  currentRent: "0",
};

type StatusState = { type: "success" | "error" | "loading"; message: string; loanId?: string };

export default function LoanDiagnosticPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<LoanForm>(initialForm);
  const [status, setStatus] = useState<StatusState | null>(null);
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);

  const setField = (key: keyof LoanForm, val: string | string[]) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const toggleArray = (arr: string[], val: string, max?: number): string[] => {
    if (arr.includes(val)) {
      return arr.filter(v => v !== val);
    }
    if (max !== undefined && arr.length >= max) {
      return arr;
    }
    return [...arr, val];
  };

  const numericInput = (val: string): string => {
    return val.replace(/[^0-9.]/g, "");
  };

  const ltv = useMemo(() => {
    const appraisal = parseFloat(form.appraisalAmount);
    if (!appraisal || appraisal <= 0) return "";
    const loan = parseFloat(form.loanAmount || "0");
    return ((loan / appraisal) * 100).toFixed(3);
  }, [form.loanAmount, form.appraisalAmount]);

  const cltv = useMemo(() => {
    const appraisal = parseFloat(form.appraisalAmount);
    if (!appraisal || appraisal <= 0) return "";
    const primary = parseFloat(form.primaryMortgageTotal || form.loanAmount || "0");
    const second = parseFloat(form.secondMortgageAmount || "0");
    return (((primary + second) / appraisal) * 100).toFixed(3);
  }, [form.primaryMortgageTotal, form.loanAmount, form.secondMortgageAmount, form.appraisalAmount]);

  const isSubmitDisabled =
    !form.ficoScore || !form.loanAmount || !form.loanType || status?.type === "loading";

  const handleCreateLoan = async () => {
    setStatus({ type: "loading", message: "Creating loan..." });
    try {
      const result = await fetchJSON<{ success: boolean; loanId?: string; error?: string }>(
        "/create-loan",
        { method: "POST", body: JSON.stringify(form) }
      );
      if (result.success) {
        setStatus({ type: "success", message: "Loan created successfully.", loanId: result.loanId });
      } else {
        setStatus({ type: "error", message: result.error || "An error occurred." });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setStatus({ type: "error", message });
    }
  };

  return (
    <div className="page-container">
      {/* Tool Selector Header */}
      <div className="tool-selector">
        <button
          className="tool-card"
          onClick={() => navigate("/")}
        >
          Bug Report Enhancer
        </button>
        <button
          className="tool-card"
          onClick={() => navigate("/aio")}
        >
          AIO Test Creator
        </button>
        <button
          className="tool-card active"
          onClick={() => navigate("/loan")}
        >
          Loan Diagnostic
        </button>
        <button
          className="tool-card settings-btn"
          onClick={() => navigate("/settings")}
        >
          Settings
        </button>
      </div>

      {/* Main Form Card */}
      <div className="loan-form-card">

        {/* Lien Type */}
        <div className="loan-section">
          <div className="loan-section-label">Lien Type *</div>
          <div className="loan-radio-group">
            {["First", "Second"].map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.lienType === opt ? " active" : ""}`}
                onClick={() => setField("lienType", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Loan Purpose */}
        <div className="loan-section">
          <div className="loan-section-label">Loan Purpose</div>
          <div className="loan-radio-group">
            {LOAN_PURPOSES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.loanPurpose === opt ? " active" : ""}`}
                onClick={() => setField("loanPurpose", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Loan Type */}
        <div className="loan-section">
          <div className="loan-section-label">Loan Type</div>
          <div className="loan-radio-group">
            {LOAN_TYPES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.loanType === opt ? " active" : ""}`}
                onClick={() => setField("loanType", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Amortization Types */}
        <div className="loan-section">
          <div className="loan-section-label">Amortization Type(s)</div>
          <div className="loan-check-group">
            {AMORTIZATION_TYPES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-check-option${form.amortizationTypes.includes(opt) ? " active" : ""}`}
                onClick={() => setField("amortizationTypes", toggleArray(form.amortizationTypes, opt))}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Loan Terms */}
        <div className="loan-section">
          <div className="loan-section-label">Loan Term(s) <span style={{ fontWeight: 400, color: "#888" }}>(max 3)</span></div>
          <div className="loan-check-group">
            {LOAN_TERMS.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-check-option${form.loanTerms.includes(opt) ? " active" : ""}`}
                onClick={() => setField("loanTerms", toggleArray(form.loanTerms, opt, 3))}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Amounts Section */}
        <div className="loan-section">
          <div className="loan-section-label">Amounts</div>
          <div className="loan-grid-3">
            {/* Product Types */}
            <div style={{ position: "relative" }}>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Product Type(s)</div>
              <button
                type="button"
                className="loan-product-btn"
                onClick={() => setProductDropdownOpen(prev => !prev)}
              >
                {form.productTypes.length === 0 ? (
                  <span style={{ color: "#aaa" }}>Select...</span>
                ) : (
                  <span style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {form.productTypes.map(pt => (
                      <span key={pt} style={{
                        background: "#e0e7ff",
                        color: "#3730a3",
                        borderRadius: 4,
                        padding: "1px 7px",
                        fontSize: "0.78rem",
                        fontWeight: 500
                      }}>
                        {pt}
                      </span>
                    ))}
                  </span>
                )}
                <span style={{ marginLeft: "auto", paddingLeft: 8 }}>&#9660;</span>
              </button>
              {productDropdownOpen && (
                <div className="loan-product-dropdown">
                  {PRODUCT_TYPES.map(opt => (
                    <div
                      key={opt}
                      className="loan-product-item"
                      onClick={() => setField("productTypes", toggleArray(form.productTypes, opt))}
                    >
                      <input
                        type="checkbox"
                        readOnly
                        checked={form.productTypes.includes(opt)}
                        style={{ marginRight: 8 }}
                      />
                      {opt}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 1st Mortgage Loan Amount */}
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>1st Mortgage Loan Amount</div>
              <div className="loan-currency-wrap">
                <span className="loan-currency-prefix">$</span>
                <input
                  className="loan-currency-input"
                  type="text"
                  value={form.loanAmount}
                  onChange={e => setField("loanAmount", numericInput(e.target.value))}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Price / Estimated Value */}
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Price / Estimated Value</div>
              <div className="loan-currency-wrap">
                <span className="loan-currency-prefix">$</span>
                <input
                  className="loan-currency-input"
                  type="text"
                  value={form.priceEstimatedValue}
                  onChange={e => setField("priceEstimatedValue", numericInput(e.target.value))}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Appraisal Amount */}
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Appraisal Amount</div>
              <div className="loan-currency-wrap">
                <span className="loan-currency-prefix">$</span>
                <input
                  className="loan-currency-input"
                  type="text"
                  value={form.appraisalAmount}
                  onChange={e => setField("appraisalAmount", numericInput(e.target.value))}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Cash-Out Amount */}
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Cash-Out Amount</div>
              <div className="loan-currency-wrap">
                <span className="loan-currency-prefix">$</span>
                <input
                  className="loan-currency-input"
                  type="text"
                  value={form.cashOutAmount}
                  onChange={e => setField("cashOutAmount", numericInput(e.target.value))}
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* LTV */}
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>LTV</div>
              <div className="loan-pct-wrap">
                <input
                  className="loan-pct-input"
                  type="text"
                  readOnly
                  value={ltv !== "" ? ltv : ""}
                  placeholder="—"
                />
                <span style={{ marginLeft: 4, color: "#555" }}>%</span>
              </div>
            </div>
          </div>

          {/* Subordinate Financing */}
          <div className="loan-subsection" style={{ marginTop: 20 }}>
            <div className="loan-subsection-title">Subordinate Financing</div>
            <div className="loan-grid-3">
              {/* Primary Mortgage Total */}
              <div>
                <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Primary Mortgage Total</div>
                <div className="loan-currency-wrap">
                  <span className="loan-currency-prefix">$</span>
                  <input
                    className="loan-currency-input"
                    type="text"
                    value={form.primaryMortgageTotal}
                    onChange={e => setField("primaryMortgageTotal", numericInput(e.target.value))}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* 2nd Mortgage Loan Amount */}
              <div>
                <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>2nd Mortgage Loan Amount</div>
                <div className="loan-currency-wrap">
                  <span className="loan-currency-prefix">$</span>
                  <input
                    className="loan-currency-input"
                    type="text"
                    value={form.secondMortgageAmount}
                    onChange={e => setField("secondMortgageAmount", numericInput(e.target.value))}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* CLTV */}
              <div>
                <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>CLTV</div>
                <div className="loan-pct-wrap">
                  <input
                    className="loan-pct-input"
                    type="text"
                    readOnly
                    value={cltv !== "" ? cltv : ""}
                    placeholder="—"
                  />
                  <span style={{ marginLeft: 4, color: "#555" }}>%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Property Type */}
        <div className="loan-section">
          <div className="loan-section-label">Property Type</div>
          <div className="loan-radio-group" style={{ flexWrap: "wrap" }}>
            {PROPERTY_TYPES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.propertyType === opt ? " active" : ""}`}
                onClick={() => setField("propertyType", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* State + County */}
        <div className="loan-section">
          <div className="loan-grid-2">
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>State</div>
              <select
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  background: "#fff",
                  color: form.state ? "#111" : "#aaa"
                }}
                value={form.state}
                onChange={e => {
                  setField("state", e.target.value);
                  setField("county", "");
                }}
              >
                <option value="">Select State...</option>
                {US_STATES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>County</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  background: form.state ? "#fff" : "#f3f4f6",
                  color: "#111",
                  boxSizing: "border-box"
                }}
                value={form.county}
                onChange={e => setField("county", e.target.value)}
                disabled={!form.state}
                placeholder={form.state ? "Enter county..." : "Select State first"}
              />
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Stories */}
        <div className="loan-section">
          <div className="loan-section-label">Stories</div>
          <div className="loan-radio-group">
            {STORIES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.stories === opt ? " active" : ""}`}
                onClick={() => setField("stories", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Number of Units */}
        <div className="loan-section">
          <div className="loan-section-label">Number of Units</div>
          <div className="loan-radio-group">
            {UNIT_COUNTS.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.numberOfUnits === opt ? " active" : ""}`}
                onClick={() => setField("numberOfUnits", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* Occupancy */}
        <div className="loan-section">
          <div className="loan-section-label">Occupancy</div>
          <div className="loan-radio-group">
            {OCCUPANCIES.map(opt => (
              <button
                key={opt}
                type="button"
                className={`loan-radio-option${form.occupancy === opt ? " active" : ""}`}
                onClick={() => setField("occupancy", opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="loan-divider" />

        {/* FICO Score, Desired Price, Desired Lock Period */}
        <div className="loan-section">
          <div className="loan-grid-3">
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>FICO Score</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.ficoScore}
                onChange={e => setField("ficoScore", numericInput(e.target.value))}
                placeholder="e.g. 720"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Desired Price</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.desiredPrice}
                onChange={e => setField("desiredPrice", numericInput(e.target.value))}
                placeholder="e.g. 100"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Desired Lock Period</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.desiredLockPeriod}
                onChange={e => setField("desiredLockPeriod", e.target.value)}
                placeholder="e.g. 30 days"
              />
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Non-QM Banner */}
        <div className="loan-nonqm-banner">
          <span>
            If Non-QM, click Review and complete all fields under the Expanded Guidelines Eligibility &amp; Pricing section to receive accurate pricing.
          </span>
          <button type="button" style={{ marginLeft: 16, flexShrink: 0 }}>
            Review
          </button>
        </div>

        <div className="loan-divider" />

        {/* DTI, First Name, Last Name */}
        <div className="loan-section">
          <div className="loan-grid-3">
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>DTI</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.dti}
                onChange={e => setField("dti", numericInput(e.target.value))}
                placeholder="e.g. 22"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>First Name</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.firstName}
                onChange={e => setField("firstName", e.target.value)}
                placeholder="First name"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Last Name</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.lastName}
                onChange={e => setField("lastName", e.target.value)}
                placeholder="Last name"
              />
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Property Address, City, Zipcode */}
        <div className="loan-section">
          <div className="loan-grid-3">
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Property Address</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.propertyAddress}
                onChange={e => setField("propertyAddress", e.target.value)}
                placeholder="Street address"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>City</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.city}
                onChange={e => setField("city", e.target.value)}
                placeholder="City"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Zipcode</div>
              <input
                type="text"
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #d1d5db",
                  fontSize: "0.95rem",
                  boxSizing: "border-box"
                }}
                value={form.zipcode}
                onChange={e => setField("zipcode", numericInput(e.target.value))}
                placeholder="ZIP code"
                maxLength={10}
              />
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Monthly Qualifying Income */}
        <div className="loan-section">
          <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Monthly Qualifying Income</div>
          <div className="loan-currency-wrap" style={{ maxWidth: 200 }}>
            <span className="loan-currency-prefix">$</span>
            <input
              className="loan-currency-input"
              type="text"
              value={form.monthlyQualifyingIncome}
              onChange={e => setField("monthlyQualifyingIncome", numericInput(e.target.value))}
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="loan-divider" />

        {/* Borrower Personal Details */}
        <div className="loan-section">
          <div className="loan-section-label">Borrower Personal Details</div>
          <div className="loan-grid-3" style={{ marginBottom: 12 }}>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Date of Birth</div>
              <input
                type="date"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.borrowerDOB}
                onChange={e => setField("borrowerDOB", e.target.value)}
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Email Address</div>
              <input
                type="email"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.borrowerEmail}
                onChange={e => setField("borrowerEmail", e.target.value)}
                placeholder="borrower@email.com"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Home Phone</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.borrowerPhone}
                onChange={e => setField("borrowerPhone", e.target.value)}
                placeholder="555-555-5555"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Mobile Phone</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.borrowerMobilePhone}
                onChange={e => setField("borrowerMobilePhone", e.target.value)}
                placeholder="555-555-5555"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Dependents</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.dependentCount}
                onChange={e => setField("dependentCount", numericInput(e.target.value))}
                placeholder="0"
              />
            </div>
          </div>

          {/* Marital Status */}
          <div style={{ marginBottom: 12 }}>
            <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Marital Status</div>
            <div className="loan-radio-group">
              {["Single", "Married", "Separated"].map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`loan-radio-option${form.maritalStatus === opt ? " active" : ""}`}
                  onClick={() => setField("maritalStatus", form.maritalStatus === opt ? "" : opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Self Employed */}
          <div>
            <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Self Employed</div>
            <div className="loan-radio-group">
              {["Yes", "No"].map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`loan-radio-option${(form.selfEmployed === "true") === (opt === "Yes") ? " active" : ""}`}
                  onClick={() => setField("selfEmployed", opt === "Yes" ? "true" : "false")}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="loan-divider" />

        {/* Current Address / Residency */}
        <div className="loan-section">
          <div className="loan-section-label">Current Address <span style={{ fontWeight: 400, color: "#888", fontSize: "0.85rem" }}>(if different from property)</span></div>
          <div className="loan-grid-3">
            <div style={{ gridColumn: "1 / -1" }}>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Street Address</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.currentStreetAddress}
                onChange={e => setField("currentStreetAddress", e.target.value)}
                placeholder="Street address"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>City</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.currentCity}
                onChange={e => setField("currentCity", e.target.value)}
                placeholder="City"
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>State</div>
              <select
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", background: "#fff", color: form.currentState ? "#111" : "#aaa" }}
                value={form.currentState}
                onChange={e => setField("currentState", e.target.value)}
              >
                <option value="">Select State...</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Zipcode</div>
              <input
                type="text"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: "0.95rem", boxSizing: "border-box" }}
                value={form.currentZipcode}
                onChange={e => setField("currentZipcode", numericInput(e.target.value))}
                placeholder="ZIP code"
                maxLength={10}
              />
            </div>
            <div>
              <div className="loan-section-label" style={{ fontSize: "0.8rem", marginBottom: 4 }}>Monthly Rent</div>
              <div className="loan-currency-wrap">
                <span className="loan-currency-prefix">$</span>
                <input
                  className="loan-currency-input"
                  type="text"
                  value={form.currentRent}
                  onChange={e => setField("currentRent", numericInput(e.target.value))}
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Create Loan Button */}
      <button
        type="button"
        className="btn-analyze"
        style={{ width: "100%", marginTop: 16 }}
        disabled={isSubmitDisabled}
        onClick={handleCreateLoan}
      >
        {status?.type === "loading" ? "Creating Loan..." : "Create Loan"}
      </button>

      {/* Status Box */}
      {status && status.type !== "loading" && (
        <div className={`status-box ${status.type}`} style={{ marginTop: 16 }}>
          <span>{status.message}</span>
          {status.type === "success" && status.loanId && (
            <span style={{ marginLeft: 8, fontWeight: 600 }}>Loan ID: {status.loanId}</span>
          )}
        </div>
      )}
    </div>
  );
}
