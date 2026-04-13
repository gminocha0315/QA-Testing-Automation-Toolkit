import { randomUUID } from "crypto";

export interface LoanPayload {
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

export interface LoanCreateResult {
  loanId: string;
  loanGUID: string;
}

// ── Value mappings (form labels → LOS API enum values) ──────────────────────

const LOAN_PURPOSE_MAP: Record<string, string> = {
  "Purchase":                       "Purchase",
  "Refi Cashout":                   "Cash-Out Refinance",
  "Refi Rate-Term/Limited C.O.":    "NoCash-Out Refinance",
  "FHA Streamline Refi":            "NoCash-Out Refinance",
  "VA Rate Reduction":              "NoCash-Out Refinance",
};

const LOAN_TYPE_MAP: Record<string, string> = {
  "Conventional":     "Conventional",
  "FHA":              "FHA",
  "VA":               "VA",
  "Non Conforming":   "NonConforming",
  "USDA Rural Housing": "USDAHousing",
};

const OCCUPANCY_MAP: Record<string, string> = {
  "Primary Residence":  "PrimaryResidence",
  "Second Home":        "SecondHome",
  "Investment Property": "InvestmentProperty",
};

const PROPERTY_TYPE_MAP: Record<string, string> = {
  "Single Family":          "SingleFamily",
  "Condo":                  "Condominium",
  "PUD":                    "PlannedUnitDevelopment",
  "Coop":                   "Cooperative",
  "Modular":                "Modular",
  "Condotel":               "Condotel",
  "Timeshare":              "Timeshare",
  "Townhouse":              "Townhouse",
  "Manufactured Single Wide":  "ManufacturedHousingSingleWide",
  "Non-Warrantable Condo":  "NonWarrantableCondominium",
  "Detached Condo":         "DetachedCondominium",
  "Manufactured Double Wide": "ManufacturedHousingDoubleWide",
};

const TERM_MONTHS_MAP: Record<string, number> = {
  "10 Yrs": 120,
  "15 Yrs": 180,
  "20 Yrs": 240,
  "25 Yrs": 300,
  "30 Yrs": 360,
  "40 Yrs": 480,
  "Non-Standard Term": 360,
};

const UNITS_MAP: Record<string, number> = {
  "One": 1, "Two": 2, "Three": 3, "Four": 4,
};

const STORIES_MAP: Record<string, number> = {
  "One": 1, "Two": 2, "Three": 3,
};

// ── Payload builder ──────────────────────────────────────────────────────────

function buildLosV3Payload(form: LoanPayload, guid: string): Record<string, unknown> {
  const now = new Date().toISOString();

  const loanAmt    = parseFloat(form.loanAmount)          || 0;
  const appraisal  = parseFloat(form.appraisalAmount)     || 0;
  const priceEst   = parseFloat(form.priceEstimatedValue) || appraisal;
  const cashOut    = parseFloat(form.cashOutAmount)        || 0;
  const secondMtg  = parseFloat(form.secondMortgageAmount) || 0;
  const primTotal  = parseFloat(form.primaryMortgageTotal) || loanAmt;
  const income     = parseFloat(form.monthlyQualifyingIncome) || 0;
  const dti        = parseFloat(form.dti)                  || 0;
  const fico       = parseInt(form.ficoScore)              || 720;
  const units      = UNITS_MAP[form.numberOfUnits]         ?? 1;
  const stories    = STORIES_MAP[form.stories]             ?? 1;
  const termMonths = TERM_MONTHS_MAP[form.loanTerms[0]]    ?? 360;
  const amortType  = form.amortizationTypes[0]             ?? "Fixed";
  const rent       = parseFloat(form.currentRent)          || 0;
  const deps       = parseInt(form.dependentCount)         || 0;
  const isSelfEmployed = form.selfEmployed === "true";

  const ltv  = appraisal > 0 ? ((loanAmt / appraisal) * 100).toFixed(2) : "0";
  const cltv = appraisal > 0 ? (((primTotal + secondMtg) / appraisal) * 100).toFixed(2) : "0";

  const losPurpose   = LOAN_PURPOSE_MAP[form.loanPurpose]   ?? form.loanPurpose;
  const losType      = LOAN_TYPE_MAP[form.loanType]         ?? form.loanType;
  const losOccupancy = OCCUPANCY_MAP[form.occupancy]        ?? form.occupancy;
  const losPropType  = PROPERTY_TYPE_MAP[form.propertyType] ?? form.propertyType;

  // Build mailing / current address only if provided
  const hasCurrentAddr = !!form.currentStreetAddress.trim();
  const mailingAddress = hasCurrentAddr ? {
    streetAddressLine1: form.currentStreetAddress,
    city: form.currentCity,
    state: form.currentState,
    zipcode: form.currentZipcode,
    country: "US",
    countryCode: "US",
  } : undefined;

  const residencies = hasCurrentAddr ? [{
    streetAddressLine1: form.currentStreetAddress,
    city: form.currentCity,
    state: form.currentState,
    zipcode: form.currentZipcode,
    country: "US",
    countryCode: "US",
    residencyType: "Current",
    residencyBasisType: rent > 0 ? "Rent" : "OwnedByYou",
    rent: rent,
    noLinkToDocumentTrackIndicator: true,
    printAttachmentIndicator: true,
  }] : [];

  const employments = income > 0 ? [{
    currentEmploymentIndicator: true,
    selfEmployedIndicator: isSelfEmployed,
    basePayAmount: income,
    monthlyIncomeAmount: income,
    employmentMonthlyIncomeAmount: income,
  }] : [];

  const creditPulls = [
    { creditScore: fico, creditScoreForDisclosure: true, type: "TransUnion" },
    { creditScore: fico, creditScoreForDisclosure: true, type: "Experian" },
    { creditScore: fico, creditScoreForDisclosure: true, type: "Equifax" },
  ];

  return {
    // Metadata
    writtenBy: "BugReportEnhancer",
    writtenAtUtc: now,
    updatedBy: "BugReportEnhancer",
    updatedAtUtc: now,
    loanId: guid,
    encompassId: guid,

    // Loan parameters
    activeLoanIndicator: true,
    amortizationType: amortType,
    amortizationTermInMonth: termMonths,
    borrowerRequestedLoanAmount: loanAmt.toString(),
    borrowerFicoScore: fico,
    annualIncome: income * 12,
    cashOutAmount: cashOut,
    combinedLoanToValue: cltv,
    loanPurpose: losPurpose,
    loanType: losType,
    loanToValue: ltv,
    subordinateLienAmount: secondMtg,
    lienPosition: form.lienType === "Second" ? 2 : 1,

    // Property
    propertyAppraisedValueAmount: appraisal.toString(),
    propertyEstimatedValueAmount: priceEst.toString(),
    propertyUsageType: losOccupancy,
    propertyProjectType: losPropType,
    financedUnits: units,
    propertyStories: stories,
    propertyAddress: {
      streetAddressLine1: form.propertyAddress,
      city: form.city,
      county: form.county,
      state: form.state,
      zipcode: form.zipcode,
    },

    // Borrower pair
    borrowerCount: 1,
    borrowerPairCount: 1,
    applications: [
      {
        borrower: {
          applicantType: "Borrower",
          borrowerIndicator: true,
          firstName: form.firstName,
          lastName: form.lastName,
          fullName: `${form.firstName} ${form.lastName}`.trim(),
          ficoScore: fico.toString(),
          middleCreditScore: fico,
          transunionCreditScore: fico,
          experianCreditScore: fico,
          equifaxCreditScore: fico,
          creditPulls,
          occupancyPropertyUsage: losOccupancy,
          annualIncomeAmount: income * 12,
          annualIncome: income * 12,
          baseMonthlyIncomeAmount: income,
          monthlyIncomeAmount: income,
          totalMonthlyIncomeAmount: income,
          debtToIncomeRatio: dti,
          ...(form.borrowerDOB    ? { birthDate: new Date(form.borrowerDOB).toISOString() } : {}),
          ...(form.borrowerEmail  ? { emailAddress: form.borrowerEmail }  : {}),
          ...(form.borrowerPhone  ? { homePhoneNumber: form.borrowerPhone } : {}),
          ...(form.borrowerMobilePhone ? { mobilePhoneNumber: form.borrowerMobilePhone } : {}),
          ...(form.maritalStatus  ? { maritalStatus: form.maritalStatus, maritalStatusType: form.maritalStatus } : {}),
          ...(deps > 0            ? { dependentCount: deps } : {}),
          selfEmployedIndicator: isSelfEmployed,
          ...(mailingAddress      ? { mailingAddress, mailingAddressSameAsPresentIndicator: !hasCurrentAddr } : {}),
          ...(residencies.length  ? { residencies } : {}),
          ...(employments.length  ? { employments } : {}),
        },
        coBorrower: {
          applicantType: "CoBorrower",
          borrowerIndicator: false,
          additionalEmploymentDoesNotApplyIndicator: true,
          currentEmploymentDoesNotApplyIndicator: true,
          doesNotOwnRealEstateIndicator: true,
          liabilitiesDoesNotApplyIndicator: true,
          otherAssetsDoesNotApplyIndicator: true,
          otherIncomeSourceDoesNotApplyIndicator: true,
          otherLiabilitiesDoesNotApplyIndicator: true,
          previousEmploymentDoesNotApplyIndicator: true,
          giftsGrantsIndicator: true,
          creditPulls: [{ creditScoreForDisclosure: false, type: "Experian" }],
          employments: [],
          residencies: [],
        },
      },
    ],

    // Origination
    companyName: "CrossCountry Mortgage, LLC",
    encompassInstanceId: "tebe11361021",
    desiredPrice: form.desiredPrice ? parseFloat(form.desiredPrice) : 100,
    desiredLockPeriod: form.desiredLockPeriod ? parseInt(form.desiredLockPeriod) : undefined,
  };
}

// ── LOS API call ─────────────────────────────────────────────────────────────

export async function createLoan(
  losApiUrl: string,
  losApiKey: string,
  form: LoanPayload
): Promise<LoanCreateResult> {
  const guid = randomUUID();
  const payload = buildLosV3Payload(form, guid);

  const url = `${losApiUrl.replace(/\/+$/, "")}/Testing/createLoanInLoansV3`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "x-api-key": losApiKey,
      "Content-Type": "application/json; x-api-version=1.0",
      "accept": "text/plain; x-api-version=1.0",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`LOS API error ${res.status}: ${await res.text()}`);
  }

  const data = await res.json() as any;

  return {
    loanId:   data?.value?.loanId   ?? data?.loanId   ?? guid,
    loanGUID: data?.value?.loanGUID ?? data?.loanGUID ?? guid,
  };
}
