const parts = require('../data/parts.json');
const troubleshooting = require('../data/troubleshooting.json');

// searches parts database using multiple strategies
function searchParts(query) {
  const lowerQuery = query.toLowerCase();
  
  // try to extract part number (format: PS followed by digits)
  const partNumberMatch = query.match(/PS\d+/i);
  if (partNumberMatch) {
    const partNumber = partNumberMatch[0].toUpperCase();
    const part = parts.find(p => p.partNumber === partNumber);
    if (part) {
      return { type: 'exact_part', data: [part] };
    }
  }
  
  // extract meaningful keywords (excluding model numbers and common words)
  const commonWords = ['the', 'for', 'my', 'and', 'or', 'with', 'from', 'broke', 'broken', 'need', 'want', 'get', 'buy'];
  const keywords = lowerQuery
    .split(/\s+/)
    .filter(word => 
      word.length > 2 && 
      !commonWords.includes(word) &&
      !/^[A-Z]{2,}[\d]{3,}/.test(word.toUpperCase()) // exclude model numbers
    );
  
  // try to extract model number
  const modelMatch = query.match(/[A-Z]{2,}[\d]{3,}[A-Z\d]*/i);
  if (modelMatch) {
    const modelNumber = modelMatch[0].toUpperCase();
    let compatibleParts = parts.filter(p => 
      p.compatibleModels?.some(m => m.toUpperCase() === modelNumber)
    );
    
    // if we have both model number AND keywords, filter by keywords too
    if (compatibleParts.length > 0 && keywords.length > 0) {
      const keywordFiltered = compatibleParts.filter(p => {
        const searchText = `${p.name} ${p.description} ${p.category}`.toLowerCase();
        // match if ANY keyword is found
        return keywords.some(keyword => searchText.includes(keyword));
      });
      
      // if keyword filtering found matches, use those; otherwise return all compatible parts
      if (keywordFiltered.length > 0) {
        return { type: 'compatible_parts_filtered', data: keywordFiltered, modelNumber };
      }
    }
    
    if (compatibleParts.length > 0) {
      return { type: 'compatible_parts', data: compatibleParts, modelNumber };
    }
  }
  
  // fallback to keyword search (more thorough than before)
  if (keywords.length > 0) {
    const matchingParts = parts.filter(p => {
      const searchText = `${p.name} ${p.description} ${p.category}`.toLowerCase();
      // match if ANY keyword is found
      return keywords.some(keyword => searchText.includes(keyword));
    });
    
    if (matchingParts.length > 0) {
      return { type: 'keyword_match', data: matchingParts.slice(0, 5) };
    }
  }
  
  return { type: 'no_match', data: [] };
}

// searches troubleshooting guides by symptoms and appliance type
function searchTroubleshooting(query, appliance = null) {
  const lowerQuery = query.toLowerCase();
  
  // infer appliance type from query if not provided
  if (!appliance) {
    if (lowerQuery.includes('refrigerator') || lowerQuery.includes('fridge') || 
        lowerQuery.includes('freezer') || lowerQuery.includes('ice maker')) {
      appliance = 'refrigerator';
    } else if (lowerQuery.includes('dishwasher')) {
      appliance = 'dishwasher';
    }
  }
  
  let relevantIssues = appliance 
    ? troubleshooting.filter(t => t.appliance === appliance)
    : troubleshooting;
  
  const matches = relevantIssues.filter(issue => {
    const issueText = `${issue.issue} ${issue.symptoms.join(' ')}`.toLowerCase();
    return lowerQuery.split(' ').some(word => 
      word.length > 3 && issueText.includes(word)
    );
  });
  
  return matches.length > 0 ? matches : [];
}

function getPartByNumber(partNumber) {
  return parts.find(p => p.partNumber.toUpperCase() === partNumber.toUpperCase());
}

function checkCompatibility(partNumber, modelNumber) {
  const part = getPartByNumber(partNumber);
  if (!part) return null;
  
  const isCompatible = part.compatibleModels?.some(
    m => m.toUpperCase() === modelNumber.toUpperCase()
  );
  
  return {
    compatible: isCompatible,
    part: part,
    modelNumber: modelNumber
  };
}

module.exports = {
  searchParts,
  searchTroubleshooting,
  getPartByNumber,
  checkCompatibility
};
