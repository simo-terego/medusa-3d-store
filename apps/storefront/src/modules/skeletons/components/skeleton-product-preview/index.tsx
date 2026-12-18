import { Container } from "@modules/common/components/ui"

const SkeletonProductPreview = () => {
  return (
    <div className="animate-pulse">
      <Container className="aspect-[9/16] w-full bg-[#1c1c1c] bg-ui-bg-subtle" />
      <div className="flex justify-between text-base-regular mt-2">
        <div className="w-2/5 h-6 bg-[#1c1c1c]"></div>
        <div className="w-1/5 h-6 bg-[#1c1c1c]"></div>
      </div>
    </div>
  )
}

export default SkeletonProductPreview
