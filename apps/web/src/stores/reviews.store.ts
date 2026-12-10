import { defineStore } from 'pinia';
import { ref } from 'vue';
import type {
  MonthlyReview,
  MonthlySnapshot,
  UpsertMonthlyReviewInput,
  YearInReview,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useReviewsStore = defineStore('reviews', () => {
  const yearReviews = ref<MonthlyReview[]>([]);
  const activeReview = ref<MonthlyReview | null>(null);
  const activeSnapshot = ref<MonthlySnapshot | null>(null);
  const yearSummary = ref<YearInReview | null>(null);
  const loadingMonth = ref(false);
  const loadingYear = ref(false);
  const saving = ref(false);

  async function fetchYearReviews(year = 2027) {
    const res = await apiClient.api.reviews.monthly.$get({
      query: { year: String(year) },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to load monthly reviews'));
    }
    const data = await res.json();
    yearReviews.value = data.reviews;
  }

  async function fetchMonthDetail(month: string) {
    loadingMonth.value = true;
    try {
      const res = await apiClient.api.reviews.monthly[':month'].$get({
        param: { month },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load monthly review'));
      }
      const data = await res.json();
      activeReview.value = data.review;
      activeSnapshot.value = data.snapshot;
      return data;
    } finally {
      loadingMonth.value = false;
    }
  }

  async function saveMonthlyReview(month: string, input: UpsertMonthlyReviewInput) {
    saving.value = true;
    try {
      const res = await apiClient.api.reviews.monthly[':month'].$put({
        param: { month },
        json: input,
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to save monthly review'));
      }
      const { review } = await res.json();
      activeReview.value = review;
      const idx = yearReviews.value.findIndex((r) => r.month === review.month);
      if (idx >= 0) {
        yearReviews.value[idx] = review;
      } else {
        yearReviews.value = [...yearReviews.value, review].sort((a, b) =>
          a.month.localeCompare(b.month),
        );
      }
      return review;
    } finally {
      saving.value = false;
    }
  }

  async function fetchYearInReview(year = 2027) {
    loadingYear.value = true;
    try {
      const res = await apiClient.api.reviews.yearly[':year'].$get({
        param: { year: String(year) },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load year-in-review'));
      }
      const data = await res.json();
      yearSummary.value = data.summary;
      return data.summary;
    } finally {
      loadingYear.value = false;
    }
  }

  return {
    yearReviews,
    activeReview,
    activeSnapshot,
    yearSummary,
    loadingMonth,
    loadingYear,
    saving,
    fetchYearReviews,
    fetchMonthDetail,
    saveMonthlyReview,
    fetchYearInReview,
  };
});
