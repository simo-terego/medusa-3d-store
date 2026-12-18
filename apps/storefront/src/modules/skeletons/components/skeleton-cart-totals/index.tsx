const SkeletonCartTotals = ({ header = true }) => {
  return (
    <div className="flex flex-col">
      {header && <div className="w-32 h-4 bg-[#22222a] mb-4"></div>}
      <div className="flex items-center justify-between">
        <div className="w-32 h-3 bg-[#22222a]"></div>
        <div className="w-32 h-3 bg-[#22222a]"></div>
      </div>

      <div className="flex items-center justify-between my-4">
        <div className="w-24 h-3 bg-[#22222a]"></div>
        <div className="w-24 h-3 bg-[#22222a]"></div>
      </div>

      <div className="flex items-center justify-between">
        <div className="w-28 h-3 bg-[#22222a] "></div>
        <div className="w-20 h-3 bg-[#22222a]"></div>
      </div>

      <div className="w-full border-b border-[#30303a] border-dashed my-4"></div>

      <div className="flex items-center justify-between">
        <div className="w-32 h-6 bg-[#22222a] mb-4"></div>
        <div className="w-24 h-6 bg-[#22222a] mb-4"></div>
      </div>
    </div>
  )
}

export default SkeletonCartTotals
