'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Investment } from '../../types/investment.types';
import { numberToWords, formatDateToOrdinal, formatCurrency } from '../../utils/document.utils';

interface Props {
    investment: Investment;
    witnesses: {
        name: string;
        nic: string;
        address: string;
    }[];
    showStencil?: boolean;
    borrowerName?: string;
}

// Page layout constants (mm) — measured from stencil image at 300 DPI
const PAGE_HEIGHT = 297;
const HEADER_ZONE = 82;     // Header design ends at ~82mm (further increased for total clearance)
const FOOTER_ZONE = 20;     // Footer design starts at ~277mm (297-20)

export function InvestmentAgreementDocument({ investment, witnesses, showStencil = false, borrowerName = 'Gunabalasingam Mathivarman' }: Props) {
    const customer = investment.customer;
    const contentRef = useRef<HTMLDivElement>(null);

    // Combine name parts for a robust display, fallback to full_name, then to underscores
    const customerName = [
        customer?.title,
        customer?.first_name,
        customer?.last_name
    ].filter(Boolean).join(' ').trim() || customer?.full_name || '__________________________________________________';

    const nicNo = customer?.customer_code?.trim() || '__________________________';

    const address = customer?.address_line_1?.trim() ? [
        customer.address_line_1,
        customer.address_line_2,
        customer.address_line_3,
        customer.city
    ].filter(Boolean).join(', ') : '__________________________________________________';

    const interestRate = investment.snapshot_payout_type === 'MONTHLY'
        ? investment.snapshot_interest_rate_monthly
        : investment.snapshot_interest_rate_maturity;

    // Lightweight page-boundary fix: push elements that cross into footer zone
    const fixPageOverlaps = useCallback(() => {
        const container = contentRef.current;
        if (!container) return;

        // Use offsetWidth (unaffected by CSS transforms like scale) for mm-to-px ratio
        const docEl = container.closest('.agreement-document') as HTMLElement;
        if (!docEl) return;
        const mmToPx = docEl.offsetWidth / 210;

        const pageH = PAGE_HEIGHT * mmToPx;
        const headerH = HEADER_ZONE * mmToPx;
        const footerH = FOOTER_ZONE * mmToPx;

        // Reset any previously applied fixes
        const children = Array.from(container.children) as HTMLElement[];
        children.forEach(el => {
            el.style.marginTop = '';
            delete el.dataset.pageFixed;
        });

        // Track a cumulative shift to avoid multiple reflow checks
        let totalShift = 0;
        
        for (const child of children) {
            // Unshifted position from content container top
            // child.offsetTop is not reliable if we change marginTop in the same loop
            // without a reflow. Instead, we use a manual accumulator.
            
            const baseTop = child.offsetTop; // Relative to padded content container
            const currentTop = baseTop + totalShift;
            const currentBottom = currentTop + child.offsetHeight;

            // Which page does the bottom of this element fall on?
            const pageIndex = Math.floor(currentBottom / pageH);
            // Footer zone starts here on that page (measured from content container top)
            const footerStart = pageIndex * pageH + (pageH - footerH);

            // If element crosses into the footer zone
            if (currentBottom > footerStart && currentTop < footerStart) {
                // How much to push to reach next page's "safe area" start
                const nextPageSafeStart = (pageIndex + 1) * pageH + headerH;
                const pushAmount = nextPageSafeStart - currentTop;
                
                child.style.marginTop = `${pushAmount}px`;
                child.dataset.pageFixed = 'true';
                totalShift += pushAmount;
            }
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(fixPageOverlaps, 200);
        return () => clearTimeout(timer);
    }, [investment, witnesses, fixPageOverlaps]);

    return (
        <div className="agreement-document relative bg-white text-black" 
             style={{ 
                 width: '210mm', 
                 margin: '0 auto',
                 position: 'relative',
                 fontFamily: "'Times New Roman', 'Cambria', serif",
                 fontSize: '9.5pt',
                 lineHeight: '1.35'
             }}>
            
            {/* Page Separators & Indicators (Preview Only) */}
            <div className="page-markers print:hidden" style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 20,
                pointerEvents: 'none'
            }}>
                {/* Visual Dashed Lines every 297mm */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    backgroundImage: 'repeating-linear-gradient(to bottom, transparent, transparent 296mm, rgba(239, 68, 68, 0.4) 296mm, rgba(239, 68, 68, 0.4) 297mm)',
                    backgroundSize: '100% 297mm'
                }} />
                
                {/* Page Labels */}
                {[...Array(10)].map((_, i) => (
                    <div key={i} style={{
                        position: 'absolute',
                        top: `${(i + 1) * 297 - 5}mm`,
                        right: '-60px',
                        color: '#ef4444',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        opacity: 0.6
                    }}>
                        PAGE {i + 1} END
                    </div>
                ))}
            </div>

            {/* Stencil Background - repeats every A4 page (preview only) */}
            {showStencil && (
                <div className="stencil-overlay print:hidden" style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '210mm',
                    height: '100%',
                    zIndex: 0,
                    opacity: 0.35,
                    pointerEvents: 'none',
                    backgroundImage: 'url(/stencils/investment_agreement_stencil.png)',
                    backgroundSize: '210mm 297mm',
                    backgroundRepeat: 'repeat-y',
                    backgroundPosition: 'top left'
                }} />
            )}

            {/* Page 1 Content */}
            <div className="relative z-10" ref={contentRef} style={{ padding: '82mm 25mm 20mm 25mm', minHeight: '297mm', fontSize: '10pt' }}>

                <h1 style={{ textAlign: 'left', fontSize: '11.5pt', fontWeight: 'bold', color: '#2b5797', margin: '0 0 6px 0', textTransform: 'uppercase' }}>
                    LOAN AGREEMENT
                </h1>

                <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', fontSize: '10.5pt' }}>AGREEMENT NO: {investment.transaction_id}</p>
                <p style={{ margin: '0 0 32px 0' }}>Made this {formatDateToOrdinal(investment.start_date)}</p>

                <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#2b5797', fontSize: '11pt' }}>BETWEEN</p>
                <div style={{ marginLeft: '1px', lineHeight: '1.5' }}>
                    <p style={{ margin: '0' }}>{customerName}</p>
                    <p style={{ margin: '0' }}>NIC No. {nicNo}</p>
                    <p style={{ margin: '0' }}>{address}.</p>
                    <p style={{ margin: '0 0 16px 0' }}>(hereinafter referred to as the &apos;Lender&apos;)</p>
                </div>

                <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#2b5797', fontSize: '11pt' }}>AND</p>

                <div style={{ marginLeft: '1px', lineHeight: '1.5' }}>
                    <p style={{ margin: '0' }}>BMS CAPITAL SOLUTIONS (PVT) LTD</p>
                    <p style={{ margin: '0' }}>No. 6, 1st Floor, Main Street, Chankanai,</p>
                    <p style={{ margin: '0' }}>Democratic Socialist Republic of Sri Lanka.</p>
                    <p style={{ margin: '0 0 24px 0' }}>(hereinafter referred to as the &apos;Borrower&apos;)</p>
                </div>

                <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#2b5797', textTransform: 'uppercase', fontSize: '11pt' }}>TERMS AND CONDITIONS</p>

                <div style={{ textAlign: 'justify', fontSize: '10pt', lineHeight: '1.4' }}>
                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>1. AUTHORITY OF DIRECTOR:</strong><br />
                        Both parties admit that {borrowerName} is the current DIRECTOR of BMS Capital Solutions (Pvt) Ltd, and both parties acknowledge that the said DIRECTOR is empowered to enter into this transaction and sign relevant documents on behalf of the company.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>2. LOAN AMOUNT:</strong><br />
                        The Borrower admits that a sum of Sri Lankan Rupees {numberToWords(investment.amount)} Only (Rs. {formatCurrency(investment.amount)}) has been received from the Lender as a loan, and the Borrower acknowledges the receipt of the said amount in full.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>3. LOAN TERM:</strong><br />
                        The loan tenure is limited to {numberToWords(investment.snapshot_policy_term)} ({investment.snapshot_policy_term}) months, commencing from {formatDateToOrdinal(investment.start_date)} to {formatDateToOrdinal(investment.maturity_date)}.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>4. INTEREST RATE:</strong><br />
                        Both parties agree that the interest rate for the entire loan amount is per {Number(interestRate).toFixed(2)}% annum.
                    </p>
                </div>
            </div>

            {/* Page 2 - Points 5-11 */}
            <div className="relative z-10" style={{ padding: '82mm 25mm 20mm 25mm', minHeight: '297mm', pageBreakBefore: 'always', fontSize: '10pt' }}>
                <div style={{ textAlign: 'justify', fontSize: '10pt', lineHeight: '1.4' }}>
                    <p style={{ margin: '0 0 4px 0' }}><strong>5. PAYMENT TERMS:</strong></p>
                    {investment.snapshot_payout_type === 'MONTHLY' ? (
                        <div style={{ marginLeft: '12px' }}>
                            <p style={{ margin: '0 0 2px 0', fontWeight: 'bold' }}>ii) Monthly Interest Payments</p>
                            <p style={{ margin: '0 0 11px 0' }}>
                                The Borrower shall be required to make monthly interest payments of Rs. {formatCurrency((Number(investment.amount) * (Number(interestRate)/100)) / 12)}. The total loan amount of Rs. {formatCurrency(investment.amount)} shall be paid in full at the end of the loan term, on {formatDateToOrdinal(investment.maturity_date)}.
                            </p>
                        </div>
                    ) : (
                        <div style={{ marginLeft: '12px' }}>
                            <p style={{ margin: '0 0 2px 0', fontWeight: 'bold' }}>i) Deferred Payment (No Monthly Payments)</p>
                            <p style={{ margin: '0 0 11px 0' }}>
                                The Borrower shall not be required to make monthly payments. Instead, the total amount of Rs. {formatCurrency(Number(investment.amount) + (Number(investment.amount) * (Number(interestRate)/100) * (Number(investment.snapshot_policy_term)/12)))}, including interest, shall be paid in full at the end of the loan term, on {formatDateToOrdinal(investment.maturity_date)}.
                            </p>
                        </div>
                    )}

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>6. EARLY REPAYMENT OPTION:</strong><br />
                        The Borrower has the right to repay the loan in full at any time before the end of the loan tenure. If the Borrower chooses to repay early, they shall only be required to pay interest accrued from the agreement date until the repayment date.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>7. STIPULATED INTEREST:</strong><br />
                        The Lender shall not be entitled to charge any interest other than what is stipulated in this agreement.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>8. PRIORITY IN CASE OF LIQUIDATION:</strong><br />
                        The Borrower assures that if, for any reason, BMS Capital Solutions (Pvt) Ltd is liquidated, priority shall be given to settle the loan before {formatDateToOrdinal(investment.maturity_date)}. The Lender is not entitled to demand the loaned money in full or in part before this date. However, in the event that the Lender requests the repayment of the loan, an annual interest rate of 7% shall be provided on the loan. If the monthly interest method is applied, this rate shall be calculated proportionately for the actual duration the funds were held, and any interest already paid shall be adjusted against the final settlement.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>9. EXTENSION OF LOAN:</strong><br />
                        The Lender has the right to consider an extension of the principal loan amount of Sri Lankan Rupees {numberToWords(investment.amount)} Only (Rs. {formatCurrency(investment.amount)}) upon the request of the Borrower.
                    </p>

                    <p style={{ margin: '0 0 11px 0' }}>
                        <strong>10. DEFAULT IN PAYMENT:</strong><br />
                        The Borrower admits that in case of failure to pay the full loan amount and interest by {formatDateToOrdinal(investment.maturity_date)}, the Lender shall be entitled to enforce the terms of this agreement and take legal action to recover the full amount.
                    </p>

                    <p style={{ margin: '0 0 20px 0' }}>
                        <strong>11. BINDING AGREEMENT:</strong><br />
                        Both parties agree that they, along with their successors, heirs, executors, and liquidators, are bound by this agreement.
                    </p>
                </div>
            </div>

            {/* Page 3 - Force Break */}
            <div className="relative z-10" style={{ padding: '72mm 25mm 20mm 25mm', minHeight: '297mm', pageBreakBefore: 'always', fontSize: '10pt' }}>
                <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#2b5797', textTransform: 'uppercase', fontSize: '11pt' }}>SIGNATURES</p>
                <p style={{ margin: '0 0 32px 0', textAlign: 'justify', fontSize: '10pt', lineHeight: '1.5' }}>
                    The parties hereby covenant with each other, for themselves and their heirs, executors, administrators, and assigns, to perform and observe all the covenants herein contained.
                </p>

                <div style={{ marginBottom: '32px' }}>
                    <p style={{ margin: '0 0 52px 0', fontSize: '10pt' }}>
                        Lender : {customerName} {nicNo !== '__________________________' ? `(NIC No: ${nicNo})` : '(NIC No: __________________________)'}
                    </p>
                    <div style={{ borderBottom: '1px solid black', width: '220px' }}></div>
                </div>

                <div style={{ marginBottom: '40px' }}>
                    <p style={{ margin: '0 0 12px 0', fontSize: '10pt' }}>Borrower: {borrowerName}, Director of BMS Capital Solutions (Pvt) Ltd</p>
                </div>

                <p style={{ margin: '80px 0 16px 0', fontWeight: 'bold', textTransform: 'uppercase', fontSize: '10.5pt' }}>WITNESSES:</p>
                {witnesses.map((w, i) => (
                    <div key={i} style={{ marginBottom: '24px', fontSize: '10pt' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4px' }}>
                            <p style={{ margin: 0 }}><strong>{i + 1}. Name:</strong> {w.name || '__________________________'}</p>
                            <div style={{ borderBottom: '1px solid black', width: '220px', flexShrink: 0 }}></div>
                        </div>
                        <p style={{ margin: '0 0 2px 24px' }}>NIC No: {w.nic || '__________________________'}</p>
                        <p style={{ margin: '0 0 0 24px' }}>Address: {w.address || '__________________________'}</p>
                    </div>
                ))}

                <div style={{ marginTop: '48px' }}>
                    <p style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: '#2b5797', textTransform: 'uppercase', fontSize: '10.5pt' }}>COMPANY DETAILS</p>
                    <p style={{ margin: 0, fontWeight: 'normal' }}>Head Office: No. 6, 1st Floor, Main Street, Chankanai</p>
                    <p style={{ margin: 0, fontWeight: 'normal' }}>Tel: 0212223556</p>
                    <p style={{ margin: 0, fontWeight: 'normal' }}>Web: www.bmscapital.lk</p>
                    <p style={{ margin: 0, fontWeight: 'normal' }}>Email: info@bmscapital.lk</p>
                </div>
            </div>
        </div>
    );
}
