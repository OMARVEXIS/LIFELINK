/*
 * matching.js  (Logic Tier - MatchingService)
 * Implements UC-05 "Match Donors" and the MatchingService class from the Class Diagram:
 *   matchDonors(), checkCompatibility(), filterByAvailability(), maxRadiusKm
 */
const LLMatching = (function () {

  // Which donor blood groups can give to a patient of each group.
  const COMPATIBLE_DONORS = {
    "A+": ["A+", "A-", "O+", "O-"],
    "A-": ["A-", "O-"],
    "B+": ["B+", "B-", "O+", "O-"],
    "B-": ["B-", "O-"],
    "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    "AB-": ["A-", "B-", "AB-", "O-"],
    "O+": ["O+", "O-"],
    "O-": ["O-"]
  };

  // checkCompatibility(): can a donor with group "donorGroup" give to "requestGroup"?
  function checkCompatibility(donorGroup, requestGroup) {
    const allowed = COMPATIBLE_DONORS[requestGroup] || [];
    return allowed.indexOf(donorGroup) !== -1;
  }

  // Straight-line distance between two cities in km (haversine formula).
  function distanceKm(cityA, cityB) {
    const a = LLConfig.CITIES[cityA];
    const b = LLConfig.CITIES[cityB];
    if (!a || !b) {
      return Infinity;
    }
    const toRad = function (deg) { return deg * Math.PI / 180; };
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  // filterByAvailability(): keeps only donors who are available, eligible, not blocked.
  function filterByAvailability(donors) {
    return donors.filter(function (donor) {
      return donor.isAvailable === true && donor.isEligible() && !donor.isBlocked;
    });
  }

  /*
   * matchDonors(request, radiusKm, excludeIds)
   * Steps (UC-05):
   *   1. read blood group + city of the request
   *   2. pick donors with a compatible blood group inside the radius
   *   3. remove unavailable / not eligible donors
   * Returns donors sorted nearest first.
   */
  function matchDonors(request, radiusKm, excludeIds) {
    const skip = excludeIds || [];
    const donors = LLStorage.where("users", function (user) {
      return user.role === LLConfig.ROLES.DONOR;
    }).map(LLModels.fromRecord);

    const candidates = donors.filter(function (donor) {
      return skip.indexOf(donor.userId) === -1 &&
        checkCompatibility(donor.bloodGroup, request.bloodGroup) &&
        distanceKm(donor.city, request.city) <= radiusKm;
    });

    return filterByAvailability(candidates).sort(function (x, y) {
      return distanceKm(x.city, request.city) - distanceKm(y.city, request.city);
    });
  }

  /*
   * findDonors(request, excludeIds)
   * Searches nearby first; if nobody is found, widens the area (FR-04).
   * Returns { donors, widened }.
   */
  function findDonors(request, excludeIds) {
    let donors = matchDonors(request, LLConfig.NEAR_KM, excludeIds);
    if (donors.length > 0) {
      return { donors: donors, widened: false };
    }
    donors = matchDonors(request, LLConfig.WIDE_KM, excludeIds);
    return { donors: donors, widened: true };
  }

  return {
    checkCompatibility: checkCompatibility,
    distanceKm: distanceKm,
    filterByAvailability: filterByAvailability,
    matchDonors: matchDonors,
    findDonors: findDonors
  };
})();
