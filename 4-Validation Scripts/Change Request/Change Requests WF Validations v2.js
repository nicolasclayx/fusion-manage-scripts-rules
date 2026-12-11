/** ****************************************************************************
    Copyright © 2026, FTI Technologies Inc.  All rights reserved.

    Script Name:                Change Requests WF Validations v2.js
    Script type:                Validation
    Original Code By/Company:   FTI
    Creation Date:              12/08/2026
    Description:                Validates Change Request workflow transitions.

    Imports:                    Change Management Library

    Revisions:  12/08/2026      NM 1.01 - Initial
**************************************************************************** **/

// This script is part of the CHANGE MANAGEMENT Template available in the Template Library
// Updated validation script for Change Requests

var msg = [];

switch(customTransID) {
    
    case 'SUBMIT_FOR_REVIEW':
        // Enforces selection of a template; comment out if you want to bypass template selection
        if (item.CHANGE_TEMPLATE === null || item.CHANGE_TEMPLATE === undefined) {
            msg.push("A change template has to be selected in properties tab before proceeding");
        }
        
        // Ensure Coordinator is assigned to prevent workflow lock at INITIATE_CO
        if (!item.COORDINATOR || item.COORDINATOR === '' || (typeof item.COORDINATOR === 'object' && !item.COORDINATOR.id && !item.COORDINATOR.dmsID)) {
            msg.push("A Coordinator must be assigned before proceeding.");
        }
        
        break;
        
    case 'SUBMIT_TECHNICAL_REVIEW':
        // Require EIC and Product Architect approvers before technical review starts
        var eicSet = item.EIC_APPROVER;
        if (eicSet === null || eicSet === undefined || eicSet === '' || (Object.prototype.toString.call(eicSet) === '[object Array]' && eicSet.length === 0)) msg.push("An EIC approver must be assigned before proceeding.");
        var paSet = item.PA_APPROVER;
        if (paSet === null || paSet === undefined || paSet === '' || (Object.prototype.toString.call(paSet) === '[object Array]' && paSet.length === 0)) msg.push("A Product Architect approver must be assigned before proceeding.");
        break;
        
    case 'SUBMIT_TO_CCB':
    case 'INITIATE_CO_SKIP_CCB':
            // Review & Impact Analysis section validation (role-based fields, same rules as the Conditions script)
            //  - a reviewer must be named for every role marked Required = Yes
            //  - every named reviewer's role (Required not "No") must be marked complete
            //  - at least one reviewer must be named overall
            var roles = [
                { name: 'Procurement',           prefix: 'PROCUREMENT' },
                { name: 'Operations',            prefix: 'OPERATIONS' },
                { name: 'Materials',             prefix: 'MATERIALS' },
                { name: 'Quality',               prefix: 'QUALITY' },
                { name: 'Aftermarket / Service', prefix: 'AS' }
            ];

            function hasName(v) {
                if (v === null || v === undefined || v === '') return false;
                if (Object.prototype.toString.call(v) === '[object Array]') return v.length > 0;
                return true;
            }
            var anyReviewer = false;
            for (var d = 0; d < roles.length; d++) {
                var role = roles[d];
                var req = item[role.prefix + '_REQUIRED'];
                var named = hasName(item[role.prefix + '_REVIEWER']);
                var done = hasName(item[role.prefix + '_REVIEWED_BY']);
                if (named) anyReviewer = true;
                if (req === 'Yes' && !named) {
                    msg.push('Review & Impact Analysis: a reviewer name must be selected for ' + role.name + '.');
                } else if (named && req !== 'No' && !done) {
                    msg.push('Review & Impact Analysis incomplete: ' + role.name + ' must be marked complete.');
                }
            }
            if (!anyReviewer) {
                msg.push('Review & Impact Analysis: at least one reviewer name must be selected before submitting to CCB.');
            }

        // Ensure Coordinator is assigned to prevent workflow lock at INITIATE_CO
        if (!item.COORDINATOR || item.COORDINATOR === '' || (typeof item.COORDINATOR === 'object' && !item.COORDINATOR.id && !item.COORDINATOR.dmsID)) {
            msg.push("A Coordinator must be assigned before proceeding.");
        }
        break;
        
    case 'INITIATE_CO':
        // Ensure Coordinator does not initiate CO before all CCB approvers have voted
        if (item.REMAINING_APPROVERS && item.REMAINING_APPROVERS.length > 0) {
            msg.push("Cannot initiate Change Order: All CCB approvers must approve before initiating the CO.");
        }
        break;
        
    case 'CR_COMPLETED':
        // Complete without a CO only after all CCB approvers have approved
        if (item.REMAINING_APPROVERS && item.REMAINING_APPROVERS.length > 0) {
            msg.push("Cannot complete Change Request: All CCB approvers must approve before completing without a Change Order.");
        }
        if (item.RESULT === "Rejected" || item.RESULT === "Cancelled") {
            msg.push("Cannot complete Change Request: the CCB result is " + item.RESULT + ".");
        }
        if (!item.APPROVED_BY || item.APPROVED_BY.length === 0) msg.push("Cannot complete Change Request: CCB approval has not been recorded.");
        break;
        
    case 'RETURN_TO_CR_REVIEW':
        validateCOCancelled();
        break;        
}

returnValue(msg);


/**
 * Validates the linked Change Order status without spawning duplicate records
 */
function validateCOStatus() {
    if(item.CHANGE_ORDER !== null && item.CHANGE_ORDER !== undefined) {
        var status = null;

        // Check directly on item.CHANGE_ORDER first, then fallback to descriptor if present
        if(item.CHANGE_ORDER.workflowState) {
            status = item.CHANGE_ORDER.workflowState;
        } else if(item.CHANGE_ORDER.descriptor && item.CHANGE_ORDER.descriptor.workflowState) {
            status = item.CHANGE_ORDER.descriptor.workflowState;
        }

        if(status && status !== "Preparation" && status !== "Perform Change" && status !== "Results Review") {
            msg.push("Selected Change Order is not in a valid status.");
        }
    }
}


/**
 * Verifies the related Change Order is cancelled
 */
function validateCOCancelled() {
    if(item.CHANGE_ORDER === null || item.CHANGE_ORDER === undefined) return;

    var stateCancelled = "Cancelled";
    var status = null;

    if(item.CHANGE_ORDER.workflowState) {
        status = item.CHANGE_ORDER.workflowState;
    } else if(item.CHANGE_ORDER.descriptor && item.CHANGE_ORDER.descriptor.workflowState) {
        status = item.CHANGE_ORDER.descriptor.workflowState;
    }

    if(status && status !== stateCancelled) {
        msg.push("This action is only allowed if the related Change Order has been cancelled.");
    }
}