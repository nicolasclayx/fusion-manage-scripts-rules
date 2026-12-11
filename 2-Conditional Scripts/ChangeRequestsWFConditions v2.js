/** ****************************************************************************
    Copyright © 2026, FTI Technologies Inc. All rights reserved.
      
    Script Name:                Change Requests WF Conditions v2.js
    Script type:                Conditions
    Original Code By/Company:   Autodesk
    Creation Date:              12/04/2026
    Description:                This script is provided by CHANGE MANAGEMENT available in the Template Library
                            
    Imports:                    Change Management Library
                                
    Revisions:  12/04/2026     1.00 - Initial - NM
                12/07/2026     1.01 - Aligned role-named cases (EIC_APPROVE, PA_APPROVE,
                                      COMPLETE_REVIEW_*) with WF Actions; fixed user resolution
                                      and removed undefined helper calls - NM

**************************************************************************** **/

var access = false;

// Defensive check to safely retrieve array lengths even if fields are null/empty
var reqCount = (item.REQUIRED_APPROVERS && item.REQUIRED_APPROVERS.length) ? item.REQUIRED_APPROVERS.length : 0;
var addCount = (item.ADDITIONAL_APPROVERS && item.ADDITIONAL_APPROVERS.length) ? item.ADDITIONAL_APPROVERS.length : 0;
var hasApprovers = (reqCount > 0 || addCount > 0);
var me = getCurrentUserName();

switch (customTransID) {

    case 'EIC_APPROVE':
        access = isRolePending("EIC_APPROVER", ["EIC_APPROVED_BY"], me);
        break;

    case 'PA_APPROVE':
        access = isRolePending("PA_APPROVER", ["PA_APPROVED_BY"], me);
        break;

    case 'SUBMIT_FOR_IMPACT_REVIEW':
    case 'SUBMIT_FOR_REVIEW':
        // Block advancing from Technical Review until all assigned EIC / PA approvers have signed off
        access = isRoleSatisfied("EIC_APPROVER", ["EIC_APPROVED_BY"], null)
              && isRoleSatisfied("PA_APPROVER",  ["PA_APPROVED_BY"],  null);
        break;
        
    case 'COMPLETE_REVIEW_PROCUREMENT':
        access = isRolePending("PROCUREMENT_REVIEWER", ["PROCUREMENT_REVIEWED_BY", "PROCUREMENT_REVIEW_COMPLETED"], me);
        break;

    case 'COMPLETE_REVIEW_OPERATIONS':
        access = isRolePending("OPERATIONS_REVIEWER", ["OPERATIONS_REVIEWED_BY", "OPERATIONS_REVIEW_COMPLETED"], me);
        break;

    case 'COMPLETE_REVIEW_MATERIAL':
    case 'COMPLETE_REVIEW_MATERIALS':
        access = isRolePending("MATERIALS_REVIEWER", ["MATERIALS_REVIEWED_BY", "MATERIALS_REVIEW_COMPLETED"], me);
        break;

    case 'COMPLETE_REVIEW_QUALITY':
        access = isRolePending("QUALITY_REVIEWER", ["QUALITY_REVIEWED_BY", "QUALITY_REVIEW_COMPLETED"], me);
        break;

    case 'COMPLETE_REVIEW_AS':
        access = isRolePending("AS_REVIEWER", ["AS_REVIEWED_BY", "AS_REVIEW_COMPLETED"], me);
        break;

    case 'REOPEN_REVIEW_PROCUREMENT':
        access = isRoleReopenable("PROCUREMENT_REVIEWER", ["PROCUREMENT_REVIEWED_BY", "PROCUREMENT_REVIEW_COMPLETED"], me);
        break;
        
    case 'REOPEN_REVIEW_OPERATIONS':
        access = isRoleReopenable("OPERATIONS_REVIEWER", ["OPERATIONS_REVIEWED_BY", "OPERATIONS_REVIEW_COMPLETED"], me);
        break;
            
    case 'REOPEN_REVIEW_MATERIALS':
        access = isRoleReopenable("MATERIALS_REVIEWER", ["MATERIALS_REVIEWED_BY", "MATERIALS_REVIEW_COMPLETED"], me);
        break;
                
    case 'REOPEN_REVIEW_QUALITY':
        access = isRoleReopenable("QUALITY_REVIEWER", ["QUALITY_REVIEWED_BY", "QUALITY_REVIEW_COMPLETED"], me);
        break;
        
    case 'REOPEN_REVIEW_AS':
        access = isRoleReopenable("AS_REVIEWER", ["AS_REVIEWED_BY", "AS_REVIEW_COMPLETED"], me);
        break;
                        
    case 'INITIATE_CO_SKIP_CCB':
        // Only allow skipping CCB if NO approvers are defined AND all Impact Analysis reviews are complete
        if (!hasApprovers && allImpactReviewsComplete()) {
            access = true;
        }
        break;

    case 'SUBMIT_TO_CCB':
        // Only allow submitting to CCB if at least ONE approver is assigned AND all Impact Analysis reviews are complete
        if (hasApprovers && allImpactReviewsComplete()) {
            access = true;
        }
        break;

    default:
        // By default, do not block other transitions that might reference this script
        access = true;
        break;
}

returnValue(access);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCurrentUserName() {
    try {
        var usr = Security.loadUser(userID);
        return usr.lastName + ", " + usr.firstName;
    } catch (e) {
        return null;
    }
}

function isEmpty(val) {
    return (val === null || val === undefined || String(val) === "" || String(val) === "No");
}

function firstExistingField(ids) {
    for (var i = 0; i < ids.length; i++) {
        if (item[ids[i]] !== undefined) return ids[i];
    }
    return null;
}

function isRolePending(userFieldId, doneFieldIds, currentUserName) {
    if (!currentUserName || item[userFieldId] === undefined) return false;
    var assigned = item[userFieldId];
    if (isEmpty(assigned)) return false;
    if (String(assigned) !== String(currentUserName)) return false;

    var doneField = firstExistingField(doneFieldIds);
    if (!doneField) return true;
    return isEmpty(item[doneField]);
}

function isRoleReopenable(userFieldId, doneFieldIds, currentUserName) {
    if (!currentUserName || item[userFieldId] === undefined) return false;
    var assigned = item[userFieldId];
    if (isEmpty(assigned)) return false;
    if (String(assigned) !== String(currentUserName)) return false;
    var doneField = firstExistingField(doneFieldIds);
    if (!doneField) return false;
    return !isEmpty(item[doneField]);
}
    
function isRoleSatisfied(userFieldId, doneFieldIds, reqFieldId) {
    if (reqFieldId && item[reqFieldId] !== undefined && item[reqFieldId] === 'No') return true;
    if (item[userFieldId] === undefined || isEmpty(item[userFieldId])) return true;

    var doneField = firstExistingField(doneFieldIds);
    if (!doneField) return true;
    return !isEmpty(item[doneField]);
}

function allImpactReviewsComplete() {
    return isRoleSatisfied("PROCUREMENT_REVIEWER", ["PROCUREMENT_REVIEWED_BY", "PROCUREMENT_REVIEW_COMPLETED"], "PROCUREMENT_REQUIRED")
        && isRoleSatisfied("OPERATIONS_REVIEWER",  ["OPERATIONS_REVIEWED_BY",  "OPERATIONS_REVIEW_COMPLETED"],  "OPERATIONS_REQUIRED")
        && isRoleSatisfied("MATERIALS_REVIEWER",   ["MATERIALS_REVIEWED_BY",   "MATERIALS_REVIEW_COMPLETED"],   "MATERIALS_REQUIRED")
        && isRoleSatisfied("QUALITY_REVIEWER",     ["QUALITY_REVIEWED_BY",     "QUALITY_REVIEW_COMPLETED"],     "QUALITY_REQUIRED")
        && isRoleSatisfied("AS_REVIEWER",          ["AS_REVIEWED_BY",          "AS_REVIEW_COMPLETED"],          "AS_REQUIRED");
}