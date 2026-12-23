package com.communityrepair.dto;

/** The three figures on the public home page. Totals only, so nothing private can leak. */
public record PublicStatsDto(long waiting, long inProgress, long repaired) {
}
