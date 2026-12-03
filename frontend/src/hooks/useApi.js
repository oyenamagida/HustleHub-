import { useEffect, useState } from "react";

//loads data when a page opens and tracks loading / error / data for it
//   const { data, error, loading } = useApi(() => api.getGigs());
//   const { data } = useApi(() => api.getGig(id), [id]);  // reload when id changes
export default function useApi(request, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    //Ignore the answer if the user has already left the page (or the id changed), so a slow, stale response doesnt overwrites newer data
    let active = true;
    setState({ data: null, error: null, loading: true });
    request()
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }));
    return () => {
      active = false;
    };
  }, deps);

  return state;
}
