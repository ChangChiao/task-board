declare namespace Order {
  interface LinePayResponse extends Api.ApiResponse {
    data: {
      url: string;
    };
  }
}
