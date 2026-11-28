
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { api } from "../services/api";

import {
  getWishlistBookId,
  readWishlist,
  saveWishlist,
  toggleWishlistBook,
  WISHLIST_UPDATED_EVENT,
} from "../services/wishlistStorage";

const WishlistContext = createContext(null);

// Handles different possible response structures from the API.
function extractWishlistBooks(response) {
  let result = response;

  if (result?.data) result = result.data;
  if (result?.wishlist) result = result.wishlist;
  else if (result?.items) result = result.items;
  else if (result?.books) result = result.books;

  if (!Array.isArray(result)) return [];

  return result.map((item) => item?.book ?? item).filter(Boolean);
}

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPendingIds] = useState([]);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      const localWishlist = readWishlist();
      setWishlist(localWishlist);
      return localWishlist;
    }

    const response = await api.get("/wishlist");
    const books = extractWishlistBooks(response);

    setWishlist(books);
    return books;
  }, [isAuthenticated]);

  // Load the appropriate wishlist when authentication changes.
  useEffect(() => {
    if (authLoading) return;

    let active = true;

    async function loadWishlist() {
      setLoading(true);

      if (!isAuthenticated) {
        const localWishlist = readWishlist();

        if (active) {
          setWishlist(localWishlist);
          setLoading(false);
        }

        return;
      }

      try {
        let serverWishlist = await refreshWishlist();

        if (!active) return;

        // Move guest wishlist items to the user's account.
        const guestWishlist = readWishlist();
        const serverIds = new Set(
          serverWishlist.map(getWishlistBookId)
        );

        for (const book of guestWishlist) {
          const bookId = getWishlistBookId(book);

          if (bookId && !serverIds.has(bookId)) {
            await api.post(`/wishlist/${bookId}`, {});
            serverIds.add(bookId);
          }
        }

        // Clear guest wishlist only after successful migration.
        if (guestWishlist.length > 0) {
          saveWishlist([]);
        }

        serverWishlist = await refreshWishlist();

        if (active) {
          setWishlist(serverWishlist);
        }
      } catch (error) {
        console.error("Failed to load wishlist:", error);

        if (active) {
          setWishlist(readWishlist());
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadWishlist();

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, refreshWishlist]);

  // Keep guest wishlist synchronized across components and browser tabs.
  useEffect(() => {
    if (isAuthenticated || authLoading) return;

    const syncWishlist = () => {
      setWishlist(readWishlist());
    };

    window.addEventListener(WISHLIST_UPDATED_EVENT, syncWishlist);
    window.addEventListener("storage", syncWishlist);

    return () => {
      window.removeEventListener(WISHLIST_UPDATED_EVENT, syncWishlist);
      window.removeEventListener("storage", syncWishlist);
    };
  }, [isAuthenticated, authLoading]);

  const isWishlisted = useCallback(
    (book) => {
      const bookId = getWishlistBookId(book);

      if (!bookId) return false;

      return wishlist.some(
        (item) => getWishlistBookId(item) === bookId
      );
    },
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (book) => {
      const bookId = getWishlistBookId(book);

      if (!bookId) return;

      // Guests use local storage.
      if (!isAuthenticated) {
        const updatedWishlist = toggleWishlistBook(book);
        setWishlist(updatedWishlist);
        return;
      }

      const alreadyWishlisted = wishlist.some(
        (item) => getWishlistBookId(item) === bookId
      );

      setPendingIds((current) => [...current, bookId]);

      try {
        if (alreadyWishlisted) {
          await api.delete(`/wishlist/${bookId}`);
        } else {
          await api.post(`/wishlist/${bookId}`, {});
        }

        await refreshWishlist();
      } catch (error) {
        console.error("Failed to update wishlist:", error);
        await refreshWishlist();
      } finally {
        setPendingIds((current) =>
          current.filter((id) => id !== bookId)
        );
      }
    },
    [isAuthenticated, wishlist, refreshWishlist]
  );

  const value = useMemo(
    () => ({
      wishlist,
      loading,
      pendingIds,
      isWishlisted,
      toggleWishlist,
      refreshWishlist,
    }),
    [
      wishlist,
      loading,
      pendingIds,
      isWishlisted,
      toggleWishlist,
      refreshWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside a WishlistProvider"
    );
  }

  return context;
}
