import React from "react";

const Rpg: React.FC = () => {
  return (
    <>
      <div className="max-w-4xl px-4 py-8 mx-auto">
        <h1 className="mb-4 text-3xl font-bold">LogiCity Description</h1>
        <p className="mb-4 text-lg">
          Welcome to the LogiCity description page!
        </p>
        <button
          className="px-4 py-2 text-white transition-colors bg-blue-500 rounded hover:bg-blue-600"
          onClick={() => {
            window.location.href = "https://logicity.pages.dev";
          }}
        >
          리뉴얼 된 공식페이지로 가기
        </button>
      </div>
    </>
  );
};

export default Rpg;
